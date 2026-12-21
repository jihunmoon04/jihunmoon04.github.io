/**
 * 저장소 경로 검증. 관리자 화면이 읽고 쓸 수 있는 곳은 세 콘텐츠 폴더뿐이고,
 * 그 안에서도 파일 종류마다 할 수 있는 일이 정해져 있다. 이 목록은 환경 변수로 넓힐 수 없다.
 */
import { ApiError } from './http.js';

export const SECTIONS = Object.freeze({
  posts: 'src/content/posts/',
  projects: 'src/content/projects/',
  archive: 'src/content/archive/',
});

/** 시리즈 목록 — 읽기만 */
export const SERIES_FILE = 'src/content/series.json';

export const IMAGE_TYPES = Object.freeze({
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
});

/** 미리보기로 보기만 하는 그림 (SVG는 스크립트를 품을 수 있어 업로드는 받지 않음) */
const VIEW_ONLY_IMAGES = Object.freeze({ '.svg': 'image/svg+xml' });

const ARCHIVE_META = new Set(['_course.json', '_unit.json', '_part.json']);
const BAD_CHARS = /[\u0000-\u001f\u007f<>:"|?*\\]/;

export const extOf = (path) => {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(i).toLowerCase() : '';
};
export const baseName = (path) => path.slice(path.lastIndexOf('/') + 1);

/**
 * 경로 문자열 자체의 검증: 상대·정규화된 '/' 구분 경로만.
 * '..', '.', 빈 조각, 숨김 파일, 역슬래시, 제어 문자, 윈도 예약 문자를 거부한다.
 */
export function cleanPath(path) {
  if (typeof path !== 'string' || path.length === 0 || path.length > 300) {
    throw new ApiError(400, 'invalid_path', '경로가 비었거나 너무 깁니다.');
  }
  if (BAD_CHARS.test(path) || path.startsWith('/') || path.includes('//')) {
    throw new ApiError(400, 'invalid_path', '경로에 쓸 수 없는 문자가 있습니다.', { path });
  }
  const parts = path.split('/');
  if (parts.length > 12) throw new ApiError(400, 'invalid_path', '폴더가 너무 깊습니다.', { path });
  for (const seg of parts) {
    if (!seg || seg === '.' || seg === '..' || seg.startsWith('.') || seg.length > 120 || /[ .]$/.test(seg)) {
      throw new ApiError(400, 'invalid_path', '경로 조각이 올바르지 않습니다.', { path });
    }
  }
  return path;
}

export function sectionOf(path) {
  for (const [name, root] of Object.entries(SECTIONS)) {
    if (path.startsWith(root) && path.length > root.length) return name;
  }
  return null;
}

/**
 * 파일 분류
 * - content: 세 영역의 .md/.mdx (읽기·쓰기·삭제, 새 .mdx 만들기는 금지)
 * - meta: 아카이브 폴더 정보 _course.json·_unit.json·_part.json (읽기·쓰기)
 * - image: 업로드 가능한 그림 (읽기·쓰기·삭제)
 * - svg: 미리보기용 읽기만
 * - series: src/content/series.json (읽기만)
 * - other: 첨부(PDF·HTML·Java 등) — 목록에 보이기만, 관리자에서 바꿀 수 없음
 */
export function classify(path) {
  cleanPath(path);
  if (path === SERIES_FILE) return { section: null, kind: 'series', ext: '.json' };
  const section = sectionOf(path);
  if (!section) return { section: null, kind: 'outside', ext: extOf(path) };
  const ext = extOf(path);
  if (ext === '.md' || ext === '.mdx') return { section, kind: 'content', ext };
  if (section === 'archive' && ARCHIVE_META.has(baseName(path))) return { section, kind: 'meta', ext };
  if (IMAGE_TYPES[ext]) return { section, kind: 'image', ext, mime: IMAGE_TYPES[ext] };
  if (VIEW_ONLY_IMAGES[ext]) return { section, kind: 'svg', ext, mime: VIEW_ONLY_IMAGES[ext] };
  return { section, kind: 'other', ext };
}

const outside = (path) =>
  new ApiError(403, 'path_not_allowed', '관리자 화면은 src/content의 글·프로젝트·아카이브 폴더만 다룰 수 있습니다.', { path });

/** 본문(텍스트)으로 읽을 수 있는 파일 */
export function assertReadableText(path) {
  const c = classify(path);
  if (c.kind === 'outside') throw outside(path);
  if (!['content', 'meta', 'series'].includes(c.kind)) {
    throw new ApiError(415, 'not_text', '텍스트로 열 수 없는 파일입니다.', { path });
  }
  return c;
}

/** 미리보기용 그림으로 읽을 수 있는 파일 */
export function assertReadableImage(path) {
  const c = classify(path);
  if (c.kind === 'outside') throw outside(path);
  if (c.kind !== 'image' && c.kind !== 'svg') throw new ApiError(415, 'not_image', '그림 파일이 아닙니다.', { path });
  return c;
}

/**
 * 쓰기(put)·삭제(delete) 허용 여부
 * @param {'put'|'delete'} op
 * @param {'text'|'blob'} [payload] put일 때 내용 종류
 */
export function assertWritable(path, op, payload) {
  const c = classify(path);
  if (c.kind === 'outside') throw outside(path);
  if (c.kind === 'series') throw new ApiError(403, 'read_only', 'series.json은 관리자 화면에서 바꿀 수 없습니다.', { path });
  if (c.kind === 'svg' || c.kind === 'other') {
    throw new ApiError(403, 'read_only', '이 종류의 첨부 파일은 관리자 화면에서 바꾸거나 지울 수 없습니다.', { path });
  }
  if (op === 'put') {
    if ((c.kind === 'content' || c.kind === 'meta') && payload !== 'text') {
      throw new ApiError(400, 'bad_change', '글과 폴더 정보는 텍스트로 저장합니다.', { path });
    }
    if (c.kind === 'image' && payload !== 'blob') {
      throw new ApiError(400, 'bad_change', '그림은 먼저 업로드한 뒤 영수증으로 저장합니다.', { path });
    }
  }
  return c;
}

/** 브랜치 내 파일 목록에서 세 영역에 속하는 것만 (series.json 포함) */
export function isListed(path) {
  return path === SERIES_FILE || sectionOf(path) !== null;
}
