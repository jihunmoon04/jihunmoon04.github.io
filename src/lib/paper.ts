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
 *   기사마다 주소는 따로 있고(/projects/himari/devlog-01 …), 같은 지면의 기사끼리는 넘기지 않고 옆으로 옮겨 갑니다.
 * 두 면 사이의 거리만큼 종이가 넘어갑니다(이웃한 면 = 한 장).
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { getStudyCourses, type CourseInfo } from '@/lib/workspace';
import { SECTIONS, weekNumber, type SectionKey } from '@/lib/site';

export type SpreadArticle =
  | { type: 'project'; href: string; title: string; entry: CollectionEntry<'projects'>; root: CollectionEntry<'projects'> }
  | { type: 'course'; href: string; title: string; course: CourseInfo; notes: number }
  | { type: 'note'; href: string; title: string; entry: CollectionEntry<'study'>; courseTitle: string }
  | { type: 'log'; href: string; title: string; entry: CollectionEntry<'logs'> };

export interface Spread {
  /** 'projects/himari' · 'study/digital-logic' · 'logs/2026-11' */
  id: string;
  section: SectionKey;
  /** 면 번호: '2-A' … */
  no: string;
  /** 지면 이름(기사 머리 줄 · 지면 머리에 씀) */
  title: string;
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
  const spreads: Record<SectionKey, Omit<Spread, 'no' | 'coverHref' | 'section'>[]> = { front: [], projects: [], study: [], logs: [] };

  for (const root of projects.filter((p) => !p.id.includes('/')).sort(byOrder)) {
    const docs = projects.filter((p) => p.id.startsWith(`${root.id}/`)).sort(byOrder);
    spreads.projects.push({
      id: `projects/${root.id}`,
      title: root.data.title,
      articles: [root, ...docs].map((entry) => ({ type: 'project', href: `/projects/${entry.id}`, title: entry.data.title, entry, root })),
    });
  }

  for (const course of getStudyCourses()) {
    const notes = study
      .filter((n) => (n.data.courseSlug ?? n.id.split('/')[0]) === course.slug)
      .sort((a, b) => weekNumber(a.data.week) - weekNumber(b.data.week) || a.data.updatedAt.valueOf() - b.data.updatedAt.valueOf());
    spreads.study.push({
      id: `study/${course.slug}`,
      title: course.title,
      articles: [
        { type: 'course', href: `/study/${course.slug}`, title: course.title, course, notes: notes.length },
        ...notes.map((entry) => ({ type: 'note' as const, href: `/study/${entry.id}`, title: entry.data.title, entry, courseTitle: entry.data.course ?? course.title })),
      ],
    });
  }

  // 기록: 한 달치가 한 지면 (최근 달이 앞, 달 안에서는 최근 글이 앞)
  const months = new Map<string, CollectionEntry<'logs'>[]>();
  for (const l of [...logs].sort((a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf())) {
    const key = monthKey.format(l.data.publishedAt);
    months.set(key, [...(months.get(key) ?? []), l]);
  }
  for (const [key, list] of months) {
    const [y, m] = key.split('-');
    spreads.logs.push({
      id: `logs/${key}`,
      title: `${y}년 ${Number(m)}월 기록`,
      articles: list.map((entry) => ({ type: 'log', href: `/logs/${entry.id}`, title: entry.data.title, entry })),
    });
  }

  const paper: PaperEntry[] = [];
  for (const s of SECTIONS) {
    paper.push({ kind: 'cover', section: s.key, no: `${s.no}면`, title: s.label, hrefs: [s.href] });
    spreads[s.key].forEach((sp, i) => {
      const spread: Spread = { ...sp, section: s.key, no: `${s.no}-${letters(i)}`, coverHref: s.href };
      paper.push({ kind: 'inner', section: s.key, no: spread.no, title: spread.title, hrefs: spread.articles.map((a) => a.href), spread });
    });
  }
  return paper;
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
