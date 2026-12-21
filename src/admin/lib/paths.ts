/**
 * 저장소 경로 ↔ 사이트 주소, 새 파일 이름 규칙. Worker(admin-worker/src/paths.js)의 허용 목록과 같은 기준.
 */
import { slug as githubSlug } from 'github-slugger';

export type Section = 'posts' | 'projects' | 'archive';
export const SECTIONS: Section[] = ['posts', 'projects', 'archive'];

export const ROOTS: Record<Section, string> = {
  posts: 'src/content/posts/',
  projects: 'src/content/projects/',
  archive: 'src/content/archive/',
};

export const SECTION_LABEL: Record<Section, string> = { posts: '글', projects: '프로젝트', archive: '아카이브' };

export const IMAGE_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif',
};
export const IMAGE_RE = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
export const UPLOADABLE_RE = /\.(png|jpe?g|gif|webp|avif)$/i;

export const isContent = (path: string) => /\.mdx?$/i.test(path);
export const isMdx = (path: string) => /\.mdx$/i.test(path);
export const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1);
export const dirName = (path: string) => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '');
export const isTemplate = (path: string) => baseName(path).startsWith('_');
export const isIndexFile = (path: string) => /^index\.mdx?$/i.test(baseName(path));

export function sectionOf(path: string): Section | null {
  for (const s of SECTIONS) if (path.startsWith(ROOTS[s]) && path.length > ROOTS[s].length) return s;
  return null;
}

/** 영역 폴더 기준 상대 경로 ('first-post.md', 'algorithms/04-dp/01-foundations/grid-dp.md') */
export const relPath = (path: string) => {
  const s = sectionOf(path);
  return s ? path.slice(ROOTS[s].length) : path;
};

/** Astro glob 로더와 같은 규칙의 글 ID (조각마다 github-slugger, 끝의 /index 제거, frontmatter slug 우선) */
export function entryId(path: string, data?: Record<string, unknown>): string {
  if (data && typeof data.slug === 'string' && data.slug) return data.slug;
  const noExt = relPath(path).replace(/\.mdx?$/i, '');
  return noExt
    .split('/')
    .map((seg) => githubSlug(seg))
    .join('/')
    .replace(/\/index$/, '');
}

export function pageUrl(path: string, data?: Record<string, unknown>): string | null {
  const s = sectionOf(path);
  if (!s || !isContent(path) || (s === 'posts' && isTemplate(path))) return null;
  return `/${s}/${entryId(path, data)}`;
}

/** 그림은 글 파일과 같은 폴더의 figures/ 아래에 둔다 (본문에는 ./figures/이름) */
export const figuresDir = (docPath: string) => `${dirName(docPath)}/figures`;

/** 글 파일 기준 상대 주소 → 저장소 경로. 저장소 밖이거나 외부 주소면 null */
export function resolveFromDoc(docPath: string, url: string): string | null {
  if (!url || /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('#') || url.startsWith('//')) return null;
  const clean = url.split(/[?#]/)[0];
  let decoded = clean;
  try {
    decoded = decodeURIComponent(clean);
  } catch {
    /* 그대로 */
  }
  // 사이트 절대 경로 '/posts/x/a.png' ↔ 'src/content/posts/x/a.png' (콘텐츠 첨부는 같은 경로로 배포됨)
  const parts = decoded.startsWith('/') ? ['src', 'content', ...decoded.slice(1).split('/')] : [...dirName(docPath).split('/'), ...decoded.split('/')];
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') {
      if (!out.length) return null;
      out.pop();
    } else out.push(p);
  }
  const resolved = out.join('/');
  return sectionOf(resolved) ? resolved : null;
}

/** 'Hello 세상! 2' → 'hello-2'. 영문 소문자·숫자·하이픈만 */
export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;
export const FOLDER_RE = /^[a-z0-9](?:[a-z0-9._-]{0,58}[a-z0-9])?$/;

/** 같은 이름이 있으면 -2, -3 … */
export function uniquePath(dir: string, base: string, ext: string, taken: Set<string>): string {
  let p = `${dir}/${base}.${ext}`;
  for (let i = 2; taken.has(p); i++) p = `${dir}/${base}-${i}.${ext}`;
  return p;
}

/** 업로드할 그림 파일 이름 (확장자는 실제 형식에서) */
export function imageBaseName(original: string, now = new Date()): string {
  const stem = slugify(original.replace(/\.[^.]+$/, ''));
  if (stem) return stem;
  const p = (n: number) => String(n).padStart(2, '0');
  return `image-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
}

/** 오늘 날짜 (서울 기준) YYYY-MM-DD */
export function todaySeoul(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Seoul' }).format(now);
}

/** 글 파일이 놓인 '자기 폴더' (폴더형 index.md면 그 폴더, 아니면 null) */
export function ownFolder(docPath: string): string | null {
  return isIndexFile(docPath) ? dirName(docPath) : null;
}
