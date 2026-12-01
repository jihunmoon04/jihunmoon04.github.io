/**
 * 신문 한 부의 면 순서 — 모든 넘김(장수·방향)과 면 번호(2-A …)의 기준.
 *
 *   1면 → 2면 → 2-A … → 3면 → 3-A … → 4면 → 4-A …
 *
 * - 표지(cover): 1~4면
 * - 속지(inner): '펼친 지면' 하나 = 기사 여러 편
 *     · 2면 프로젝트: 프로젝트 하나(소개 + 세부 문서들)가 펼친 지면 하나
 *     · 3면 학습:     과목 하나(과목 소개 + 노트들)가 펼친 지면 하나
 *     · 4면 기록:     한 달치 기록이 펼친 지면 하나
 *   프로젝트·과목 폴더 안에 하위 폴더(단원)를 두면 단원 하나가 지면 하나가 됨 (연재 지면):
 *     3-A 과목 개요(소개 + 폴더 밖 노트) → 3-A1 첫 단원 → 3-A2 … — 더 깊은 폴더는 그 단원에 합침
 *   단원 폴더 여러 개를 장 폴더(`_part.json`)로 묶을 수 있음: 지면은 그대로 단원마다 하나, 장은 묶음 이름일 뿐
 *   기사마다 주소는 따로 있고(/projects/himari/devlog-01 …), 같은 지면의 기사끼리는 넘기지 않고 옆으로 옮겨 갑니다.
 * 두 면 사이의 거리만큼 종이가 넘어갑니다(이웃한 면 = 한 장).
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { getPartInfo, getStudyCourses, getUnitInfo, type CourseInfo, type PartInfo, type UnitInfo } from '@/lib/workspace';
import { SECTIONS, weekNumber, type SectionKey } from '@/lib/site';

export type SpreadArticle =
  | { type: 'project'; href: string; title: string; entry: CollectionEntry<'projects'>; root: CollectionEntry<'projects'>; unit?: string }
  | { type: 'course'; href: string; title: string; course: CourseInfo; notes: number; units: string[] }
  | { type: 'note'; href: string; title: string; entry: CollectionEntry<'study'>; courseTitle: string; unit?: string }
  | { type: 'log'; href: string; title: string; entry: CollectionEntry<'logs'> };

export interface Spread {
  /** 'projects/himari' · 'study/digital-logic' · 'logs/2026-11' */
  id: string;
  section: SectionKey;
  /** 면 번호: '2-A' … */
  no: string;
  /** 지면 이름(기사 머리 줄 · 지면 머리에 씀). 단원 지면은 '과목 · 단원' */
  title: string;
  /** 같은 프로젝트·과목의 지면 묶음 (단원이 있으면 여러 지면) */
  group: { id: string; title: string };
  /** 단원 지면이면 단원 이름과 연재 위치 (n/of — 개요 지면 포함). 장 안의 단원이면 이름이 '4장 · 단원' */
  unit?: { title: string; n: number; of: number };
  /** 장 폴더(`_part.json`) 안의 단원이면 장 이름 — 오늘의 지면 카드에서 단원들을 장별로 묶음 */
  part?: string;
  /** 오늘의 지면 카드에 쓰는 짧은 이름 (단원 이름 · 개요) */
  short: string;
  /** 돌아갈 표지 */
  coverHref: string;
  articles: SpreadArticle[];
}

export interface PaperEntry {
  kind: 'cover' | 'inner';
  section: SectionKey;
  /** '2면' · '2-A' */
  no: string;
  title: string;
  /** 이 면에 속한 주소들 — 표지는 하나, 펼친 지면은 기사 수만큼(읽는 순서) */
  hrefs: string[];
  spread?: Spread;
}

export const normPath = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

const letters = (i: number) => {
  let s = '';
  let n = i;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
};

const monthKey = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Seoul' });

let cache: Promise<PaperEntry[]> | null = null;

export function getPaper(): Promise<PaperEntry[]> {
  cache ??= build();
  return cache;
}

async function build(): Promise<PaperEntry[]> {
  const [projects, study, logs] = await Promise.all([getCollection('projects'), getCollection('study'), getCollection('logs')]);
  const byOrder = <T extends { id: string; data: { order: number } }>(a: T, b: T) => a.data.order - b.data.order || a.id.localeCompare(b.id);
  // 지면 묶음: 하나의 프로젝트·과목. 묶음 안의 지면에는 같은 글자(2-A)를 쓰고 단원은 뒤에 번호(2-A1 …)
  const groups: Record<SectionKey, Draft[][]> = { front: [], projects: [], study: [], logs: [] };

  for (const root of projects.filter((p) => !p.id.includes('/')).sort(byOrder)) {
    const docs = projects.filter((p) => p.id.startsWith(`${root.id}/`));
    const { base, units } = splitUnits('projects', root.id, docs, byOrder);
    const art = (entry: CollectionEntry<'projects'>, unit?: string): SpreadArticle => ({
      type: 'project',
      href: `/projects/${entry.id}`,
      title: entry.data.title,
      entry,
      root,
      unit,
    });
    groups.projects.push(series(`projects/${root.id}`, root.data.title, [art(root), ...base.map((e) => art(e))], units, art));
  }

  const byWeek = (a: CollectionEntry<'study'>, b: CollectionEntry<'study'>) =>
    weekNumber(a.data.week) - weekNumber(b.data.week) || a.data.updatedAt.valueOf() - b.data.updatedAt.valueOf();
  for (const course of getStudyCourses()) {
    const notes = study.filter((n) => (n.data.courseSlug ?? n.id.split('/')[0]) === course.slug);
    const { base, units } = splitUnits('study', course.slug, notes, byWeek);
    const note = (entry: CollectionEntry<'study'>, unit?: string): SpreadArticle => ({
      type: 'note',
      href: `/study/${entry.id}`,
      title: entry.data.title,
      entry,
      courseTitle: entry.data.course ?? course.title,
      unit,
    });
    const intro: SpreadArticle = {
      type: 'course',
      href: `/study/${course.slug}`,
      title: course.title,
      course,
      notes: notes.length,
      units: units.map(unitTitle),
    };
    // 과목 소개 기사는 실을 것(자료실)이 있을 때만 — 노트가 하나도 없으면 빈 과목이라도 보이게 둠
    const withIntro = course.attachments.length > 0 || notes.length === 0;
    groups.study.push(series(`study/${course.slug}`, course.title, [...(withIntro ? [intro] : []), ...base.map((e) => note(e))], units, note));
  }

  // 기록: 한 달치가 한 지면 (최근 달이 앞, 달 안에서는 최근 글이 앞)
  const months = new Map<string, CollectionEntry<'logs'>[]>();
  for (const l of [...logs].sort((a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf())) {
    const key = monthKey.format(l.data.publishedAt);
    months.set(key, [...(months.get(key) ?? []), l]);
  }
  for (const [key, list] of months) {
    const [y, m] = key.split('-');
    const title = `${y}년 ${Number(m)}월 기록`;
    const id = `logs/${key}`;
    groups.logs.push([
      {
        id,
        title,
        short: title,
        group: { id, title },
        articles: list.map((entry) => ({ type: 'log', href: `/logs/${entry.id}`, title: entry.data.title, entry })),
      },
    ]);
  }

  const paper: PaperEntry[] = [];
  for (const s of SECTIONS) {
    paper.push({ kind: 'cover', section: s.key, no: `${s.no}면`, title: s.label, hrefs: [s.href] });
    groups[s.key].forEach((g, i) => {
      g.forEach((sp, k) => {
        const spread: Spread = { ...sp, section: s.key, no: `${s.no}-${letters(i)}${sp.unit ? sp.unit.n : ''}`, coverHref: s.href };
        if (spread.articles.length > MANY) {
          console.warn(`[paper] ${spread.no} '${spread.title}'에 기사가 ${spread.articles.length}편 — 단원 폴더로 나누면 지면이 덜 빽빽해집니다.`);
        }
        paper.push({ kind: 'inner', section: s.key, no: spread.no, title: spread.title, hrefs: spread.articles.map((a) => a.href), spread });
      });
    });
  }
  return paper;
}

type Draft = Omit<Spread, 'no' | 'coverHref' | 'section'>;

/** 한 지면에 이보다 많이 실리면 빌드할 때 알려 줌 (나누는 건 직접 — 폴더로) */
const MANY = 10;

type Unit<E> = { info: UnitInfo; part: PartInfo | null; entries: E[] };
/** 기사 머리·지면 이름에 쓰는 단원의 온전한 이름 — 장 안의 단원이면 '4장 · 단원 이름' */
const unitTitle = (u: { info: UnitInfo; part: PartInfo | null }) => (u.part ? `${u.part.label} · ${u.info.title}` : u.info.title);

/**
 * 프로젝트·과목 폴더의 글을 '폴더 밖(개요 지면)'과 '단원 폴더별'로 나눔.
 * 단원 폴더는 바로 아래 폴더, 또는 장 폴더(`_part.json`) 안의 폴더. 그보다 깊은 폴더는 그 단원에 합침
 */
function splitUnits<E extends { id: string; filePath?: string }>(
  collection: 'projects' | 'study',
  root: string,
  entries: E[],
  sort: (a: E, b: E) => number
) {
  const base: E[] = [];
  const byFolder = new Map<string, { part: PartInfo | null; list: E[] }>();
  const partOf = new Map<string, PartInfo | null>();
  for (const e of entries) {
    const rel = (e.filePath ?? '').replaceAll('\\', '/').split(`content/${collection}/${root}/`)[1] ?? '';
    const parts = rel.split('/');
    if (parts.length < 2) {
      base.push(e);
      continue;
    }
    if (!partOf.has(parts[0])) partOf.set(parts[0], getPartInfo(collection, root, parts[0]));
    const part = parts.length > 2 ? partOf.get(parts[0])! : null;
    const folder = part ? `${parts[0]}/${parts[1]}` : parts[0];
    const slot = byFolder.get(folder) ?? { part, list: [] };
    slot.list.push(e);
    byFolder.set(folder, slot);
  }
  // 장은 장의 순서로, 장 안의 단원은 단원의 순서로 (장 밖의 단원과 장은 같은 줄에서 order로 섞임)
  const key = (u: Unit<E>) => [u.part ? u.part.order : u.info.order, u.part ? u.info.order : 0];
  const units: Unit<E>[] = [...byFolder]
    .map(([folder, { part, list }]) => ({ info: getUnitInfo(collection, root, folder), part, entries: list.sort(sort) }))
    .sort((a, b) => {
      const [a1, a2] = key(a);
      const [b1, b2] = key(b);
      return a1 - b1 || a2 - b2 || a.info.folder.localeCompare(b.info.folder);
    });
  return { base: base.sort(sort), units };
}

/** 지면 묶음: 개요 지면(소개 + 폴더 밖 글 — 실을 게 있을 때만) 다음에 단원마다 지면 하나 (2-A1, 2-A2 …) */
function series<E>(id: string, title: string, first: SpreadArticle[], units: Unit<E>[], art: (e: E, unit: string) => SpreadArticle): Draft[] {
  const group = { id, title };
  const of = units.length;
  return [
    ...(first.length ? [{ id, title, short: units.length ? '개요' : title, group, articles: first }] : []),
    ...units.map((u, k) => ({
      id: `${id}/${u.info.folder}`,
      title: `${title} · ${unitTitle(u)}`,
      // 오늘의 지면 카드에서는 장 이름 아래 단원 이름만
      short: u.info.title,
      group,
      ...(u.part ? { part: u.part.title } : {}),
      unit: { title: unitTitle(u), n: k + 1, of },
      articles: u.entries.map((e) => art(e, unitTitle(u))),
    })),
  ];
}

/** 프로젝트·과목 묶음의 첫 기사 주소 ('study/algorithms' → 첫 지면의 첫 기사) */
export async function groupFirstHref(groupId: string) {
  return (await getPaper()).find((p) => p.spread?.group.id === groupId)?.hrefs[0];
}

/** 이 주소가 실린 면과 그 안에서 몇 번째 기사인지 */
export async function paperEntryOf(path: string) {
  const paper = await getPaper();
  const href = normPath(path);
  const index = paper.findIndex((p) => p.hrefs.includes(href));
  const entry = paper[index];
  return { paper, index, entry, article: entry ? entry.hrefs.indexOf(href) : -1 };
}

/** 이 주소의 펼친 지면과 기사 위치 (속지 페이지에서 사용) */
export async function spreadOf(path: string) {
  const { entry, article } = await paperEntryOf(path);
  if (!entry?.spread) throw new Error(`이 주소가 실린 지면을 찾지 못했습니다: ${path}`);
  return { spread: entry.spread, current: article };
}

/** 주소 → 면 번호 ('▶ 2-A면에 계속' 같은 안내에 사용) */
export async function paperNumbers() {
  const map = new Map<string, string>();
  for (const p of await getPaper()) p.hrefs.forEach((h) => map.set(h, p.no));
  return map;
}
