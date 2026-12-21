/**
 * 파일 목록 + frontmatter → 화면 목록
 */
import { parseFm, splitDoc } from './frontmatter.ts';
import { ROOTS, baseName, dirName, entryId, isContent, isTemplate, pageUrl, relPath, sectionOf, type Section } from './paths.ts';
import type { TreeFile } from './api.ts';

export interface DocMeta {
  data: Record<string, unknown>;
  /** frontmatter를 끝까지 읽었는지 */
  complete: boolean;
}

export function parseHead(head: string): DocMeta {
  const d = splitDoc(head);
  if (!d.hasFm) return { data: {}, complete: true };
  const p = parseFm(d.fm);
  return { data: p.ok ? p.data : {}, complete: p.ok };
}

export interface ListItem {
  path: string;
  sha: string;
  section: Section;
  title: string;
  hasMeta: boolean;
  date: string;
  draft: boolean;
  template: boolean;
  series: string;
  tags: string[];
  summary: string;
  url: string | null;
  /** 아카이브: 과목 폴더, 프로젝트: 프로젝트 폴더 */
  group: string;
  /** 아카이브: 과목 폴더 아래 단원 경로 */
  sub: string;
  mdx: boolean;
  order: number;
}

const str = (v: unknown) => (typeof v === 'string' ? v : v instanceof Date ? v.toISOString().slice(0, 10) : '');
const dateStr = (v: unknown) => {
  const s = str(v);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : s;
};

export function buildItems(files: TreeFile[], meta: Map<string, DocMeta>, section: Section): ListItem[] {
  return files
    .filter((f) => sectionOf(f.path) === section && isContent(f.path))
    .map((f) => {
      const m = meta.get(f.sha);
      const data = m?.data ?? {};
      const rel = relPath(f.path);
      const parts = rel.split('/');
      const group = parts.length > 1 ? parts[0] : '';
      const sub = section === 'archive' ? parts.slice(1, -1).join('/') : '';
      return {
        path: f.path,
        sha: f.sha,
        section,
        title: str(data.title) || baseName(f.path),
        hasMeta: !!m,
        date: dateStr(section === 'posts' ? data.date : data.updatedAt),
        draft: data.draft === true,
        template: section === 'posts' && isTemplate(f.path),
        series: str(data.series),
        tags: Array.isArray(data.tags) ? data.tags.map(String) : Array.isArray(data.stack) ? data.stack.map(String) : [],
        summary: str(data.summary) || str(data.tagline),
        url: pageUrl(f.path, data),
        group,
        sub,
        mdx: /\.mdx$/i.test(f.path),
        order: typeof data.order === 'number' ? data.order : 99,
      };
    });
}

/** 아카이브 과목 이름 (_course.json의 title) */
export function courseTitles(files: TreeFile[], jsonHeads: Map<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of files) {
    const m = /^src\/content\/archive\/([^/]+)\/_course\.json$/.exec(f.path);
    if (!m) continue;
    try {
      const t = JSON.parse(jsonHeads.get(f.sha) ?? '{}').title;
      if (typeof t === 'string') out.set(m[1], t);
    } catch {
      /* 무시 */
    }
  }
  return out;
}

/** 아카이브 과목 폴더와 그 안의 (글이 있는) 하위 폴더 */
export function archiveFolders(files: TreeFile[]) {
  const courses = new Map<string, Set<string>>();
  for (const f of files) {
    if (!f.path.startsWith(ROOTS.archive)) continue;
    const parts = relPath(f.path).split('/');
    if (parts.length < 2) continue;
    const set = courses.get(parts[0]) ?? new Set<string>();
    if (isContent(f.path) && parts.length > 2) set.add(parts.slice(1, -1).join('/'));
    courses.set(parts[0], set);
  }
  return courses;
}

export function projectFolders(files: TreeFile[]) {
  const out = new Set<string>();
  for (const f of files) {
    if (!f.path.startsWith(ROOTS.projects)) continue;
    const parts = relPath(f.path).split('/');
    if (parts.length > 1 && isContent(f.path)) out.add(parts[0]);
  }
  return [...out].sort();
}

/** 같은 영역의 글 ID들 (새 글 주소 겹침 확인) */
export function existingIds(files: TreeFile[], section: Section) {
  return new Set(files.filter((f) => sectionOf(f.path) === section && isContent(f.path)).map((f) => entryId(f.path)));
}

/** 이 글을 지울 때 함께 지울 수 있는 첨부 (자기 폴더에 다른 글이 없을 때만) */
export function folderAttachments(files: TreeFile[], docPath: string) {
  if (!/\/index\.mdx?$/i.test(docPath)) return null;
  const dir = `${dirName(docPath)}/`;
  const inside = files.filter((f) => f.path.startsWith(dir) && f.path !== docPath);
  if (inside.some((f) => isContent(f.path))) return null;
  return {
    images: inside.filter((f) => /\.(png|jpe?g|gif|webp|avif)$/i.test(f.path)),
    others: inside.filter((f) => !/\.(png|jpe?g|gif|webp|avif)$/i.test(f.path)),
  };
}
