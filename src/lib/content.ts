/**
 * 콘텐츠 목록과 순서 — 글(posts) · 시리즈(series) · 프로젝트(projects) · 아카이브(archive)
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { getArchiveCourses, getPartInfo, getUnitInfo, type CourseInfo } from '@/lib/workspace';
import { resolveFolderUrl, weekNumber } from '@/lib/site';

/* ================================================================ 글 */
export type Post = CollectionEntry<'posts'>;
export type Series = CollectionEntry<'series'>;

/** 최신 글이 앞. 배포 빌드에서는 초안(draft) 제외 */
export async function getPosts(): Promise<Post[]> {
  const all = await getCollection('posts', (p) => import.meta.env.DEV || !p.data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
}

export async function getSeriesList(): Promise<Series[]> {
  const all = await getCollection('series');
  return all.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
}

/** 시리즈별 글 (시리즈 안에서는 오래된 글이 앞 = 읽는 순서) */
export async function postsBySeries() {
  const [posts, series] = await Promise.all([getPosts(), getSeriesList()]);
  return series.map((s) => ({
    series: s,
    posts: posts.filter((p) => p.data.series?.id === s.id).reverse(),
  }));
}

export const postHref = (p: Post) => `/posts/${p.id}`;

/** 글 폴더 기준 상대경로 표지('./cover.png') → 공개 주소 */
export function postCover(p: Post) {
  const dir = (p.filePath ?? '').replaceAll('\\', '/').split('content/posts/')[1]?.split('/').slice(0, -1).join('/');
  return resolveFolderUrl(p.data.cover, `/posts${dir ? `/${dir}` : ''}`);
}

/** 시리즈마다 고정된 색 (표지가 없을 때 썸네일) */
const HUES = [220, 160, 28, 280, 350, 195];
export function seriesHue(id: string | undefined, all: Series[]) {
  if (!id) return 240;
  const i = all.findIndex((s) => s.id === id);
  return HUES[(i < 0 ? 0 : i) % HUES.length];
}

/* ================================================================ 프로젝트 */
export type Project = CollectionEntry<'projects'>;

export async function getProjects() {
  const all = await getCollection('projects', (p) => import.meta.env.DEV || !p.data.draft);
  const roots = all
    .filter((p) => !p.id.includes('/'))
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
  return roots.map((root) => ({
    root,
    docs: all
      .filter((p) => p.id.startsWith(`${root.id}/`))
      .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id)),
  }));
}

export const projectCover = (p: Project) => resolveFolderUrl(p.data.cover, `/projects/${p.id.split('/')[0]}`);

/* ================================================================ 아카이브 */
export type Note = CollectionEntry<'archive'>;

export interface ArchiveSection {
  /** 단원 이름 (장 안이면 '4장 · 단원') — 단원 폴더 밖 노트는 null */
  title: string | null;
  notes: Note[];
}

export interface ArchiveCourse {
  course: CourseInfo;
  sections: ArchiveSection[];
  /** 읽는 순서대로 펼친 목록 (이전/다음 글) */
  flat: Note[];
}

let archiveCache: Promise<ArchiveCourse[]> | null = null;

export function getArchive() {
  archiveCache ??= buildArchive();
  return archiveCache;
}

async function buildArchive(): Promise<ArchiveCourse[]> {
  const notes = await getCollection('archive');
  const byWeek = (a: Note, b: Note) =>
    weekNumber(a.data.week) - weekNumber(b.data.week) ||
    a.data.updatedAt.valueOf() - b.data.updatedAt.valueOf() ||
    a.id.localeCompare(b.id);

  return getArchiveCourses().map((course) => {
    const mine = notes.filter((n) => relPath(n).split('/')[0] === course.slug);
    const base: Note[] = [];
    const folders = new Map<string, { part: ReturnType<typeof getPartInfo>; list: Note[] }>();
    const partOf = new Map<string, ReturnType<typeof getPartInfo>>();

    for (const n of mine) {
      const parts = relPath(n).split('/').slice(1); // 과목 폴더 아래
      if (parts.length < 2) {
        base.push(n);
        continue;
      }
      if (!partOf.has(parts[0])) partOf.set(parts[0], getPartInfo('archive', course.slug, parts[0]));
      const part = parts.length > 2 ? partOf.get(parts[0])! : null;
      const folder = part ? `${parts[0]}/${parts[1]}` : parts[0];
      const slot = folders.get(folder) ?? { part, list: [] };
      slot.list.push(n);
      folders.set(folder, slot);
    }

    const units = [...folders]
      .map(([folder, { part, list }]) => ({ info: getUnitInfo('archive', course.slug, folder), part, list: list.sort(byWeek) }))
      .sort((a, b) => {
        const ka = [a.part ? a.part.order : a.info.order, a.part ? a.info.order : 0];
        const kb = [b.part ? b.part.order : b.info.order, b.part ? b.info.order : 0];
        return ka[0] - kb[0] || ka[1] - kb[1] || a.info.folder.localeCompare(b.info.folder);
      });

    const sections: ArchiveSection[] = [
      ...(base.length ? [{ title: null, notes: base.sort(byWeek) }] : []),
      ...units.map((u) => ({ title: u.part ? `${u.part.label} · ${u.info.title}` : u.info.title, notes: u.list })),
    ];
    return { course, sections, flat: sections.flatMap((s) => s.notes) };
  });
}

/** 'src/content/archive/algorithms/04-dp/…/x.md' → 'algorithms/04-dp/…/x.md' */
function relPath(n: Note) {
  return (n.filePath ?? '').replaceAll('\\', '/').split('content/archive/')[1] ?? n.id;
}

export const noteHref = (n: Note) => `/archive/${n.id}`;
/** 신문판 시절 주소 — 그때 남긴 코멘트(Utterances)를 그대로 잇는 데 씀 */
export const legacyNoteHref = (n: Note) => `/study/${n.id}`;

export async function archiveCount() {
  return (await getArchive()).reduce((s, c) => s + c.flat.length, 0);
}
