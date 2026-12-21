import type { Backdrop } from './backdrops';

/**
 * 사이트 전역 설정 — 이름, 소개, 연락처는 여기 한 곳만 고치면 전체에 반영됩니다.
 */
export const SITE = {
  /** 머리글 왼쪽 로고 글자 */
  brand: 'Jihun’s log',
  /** 글이나 프로젝트에서 따로 지정하지 않았을 때의 배경. src/lib/backdrops.ts 참고 */
  backdrop: 'city' satisfies Backdrop,
  /** 페이지 제목 뒤에 붙는 이름 */
  title: '문지훈',
  description: '컴퓨터공학을 공부하며 배운 것과 만든 것을 기록합니다.',
  domain: 'jihunmoon04.github.io',
  owner: {
    name: '문지훈',
    nameEn: 'Moon JiHun',
    // TODO: 본인 소개로 바꿔 주세요.
    role: '컴퓨터공학 전공 · 학생 개발자',
    bio: '컴퓨터공학을 공부하며 배운 것과 만든 것을 기록합니다.',
  },
  links: [
    { label: 'GitHub', href: 'https://github.com/jihunmoon04' },
    // { label: 'Email', href: 'mailto:you@example.com' },
    // { label: '이력서', href: '/resume.pdf' },
  ],
  /**
   * 관리자 화면(/admin/)이 부르는 Cloudflare Worker 주소 — 비밀값이 아니라 공개돼도 되는 주소입니다.
   * 예: 'https://jihun-admin.<계정 하위 도메인>.workers.dev' (끝에 / 없이). 비어 있으면 관리자 화면이 설정 안내를 보여 줍니다.
   * 개발 서버(npm run dev)에서는 로컬 모의 Worker(http://127.0.0.1:8787)를 씁니다. 안내: docs/admin-setup.md
   */
  admin: {
    apiUrl: 'https://jihun-admin.jihunmoon04.workers.dev',
  },
  comments: {
    repo: 'jihunmoon04/jihunmoon04.github.io',
    /** 이슈에 라벨을 붙이려면 GitHub 저장소에 같은 이름의 라벨을 먼저 만든 뒤 여기에 적으세요 */
    label: '',
  },
} as const;

export const NAV = [
  { href: '/posts', label: '글' },
  { href: '/projects', label: '프로젝트' },
  { href: '/archive', label: '아카이브' },
  { href: '/about', label: '소개' },
] as const;

export const STATUS_LABEL = {
  'IN PROGRESS': '진행 중',
  ACTIVE: '운영 중',
  SHIPPED: '완료',
  ARCHIVED: '보관',
} as const;

const TZ = 'Asia/Seoul';
const partsFmt = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: TZ });

/** 2026.11.27 */
export const shortDate = (d: Date) => partsFmt.format(d).replaceAll('-', '.');

/** 11.27 */
export const monthDay = (d: Date) => shortDate(d).slice(5);

/** <time datetime> 용 YYYY-MM-DD */
export const isoDate = (d: Date) => partsFmt.format(d);

export const yearOf = (d: Date) => Number(partsFmt.format(d).slice(0, 4));

/** 'WEEK 04' → 4, 없으면 Infinity (정렬 시 뒤로) */
export const weekNumber = (week?: string) => {
  const m = week?.match(/\d+/);
  return m ? Number(m[0]) : Number.POSITIVE_INFINITY;
};

/** 폴더 기준 상대경로(./file)를 공개 URL로 변환 */
export const resolveFolderUrl = (raw: string | undefined, base: string) => {
  if (!raw) return undefined;
  if (raw.startsWith('./')) return `${base}/${raw.slice(2)}`;
  return raw;
};

/** 본문 길이로 대략적인 읽는 시간(분) — 한글 기준 분당 약 500자 */
export function readingMinutes(body: string | undefined) {
  if (!body) return 1;
  const text = body
    .replace(/^import .*$/gm, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/[#>*`$|\-_[\]()]/g, '')
    .replace(/\s+/g, '');
  return Math.max(1, Math.round(text.length / 500));
}

export const normPath = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
