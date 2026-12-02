/**
 * 사이트 전역 설정 — 제호, 소개, 연락처는 여기 한 곳만 고치면 전체에 반영됩니다.
 */
export const SITE = {
  /** 제호 — 페이지 제목 등에 쓰이는 전체 이름 */
  nameplate: 'The Moon Ledger',
  /** 1면 제호 표기: 작은 이탤릭 + 큰 대문자 */
  nameplateSmall: 'The',
  nameplateMain: 'Moon Ledger',
  /** 1면 헤드라인 — 마지막 줄은 검은 띠로 강조됩니다 */
  headline: ['배우고,', '만들고,', '기록한다.'],
  headlineEn: 'LEARN — BUILD — RECORD',
  domain: 'jihunmoon04.github.io',
  motto: '배운 것과 만든 것을 기록하는 개인 신문',
  city: 'SEOUL',
  /** 창간일 — 1면 "창간 N일째" 표기에 사용 */
  founded: '2026-09-01',
  owner: {
    name: 'Moon JiHun',
    // TODO: 본인 소개로 바꿔주세요.
    role: '컴퓨터공학 전공 · 학생 개발자',
    bio: '전공 수업에서 배운 원리를 직접 만들어 보고, 그 과정을 문서와 발표자료로 남깁니다.',
  },
  links: [
    { label: 'GitHub', href: 'https://github.com/jihunmoon04' },
    // { label: 'Email', href: 'mailto:you@example.com' },
  ],
  comments: {
    repo: 'jihunmoon04/jihunmoon04.github.io',
    /** 이슈에 라벨을 붙이려면 GitHub 저장소에 같은 이름의 라벨을 먼저 만든 뒤 여기에 적으세요 */
    label: '',
  },
} as const;

export type SectionKey = 'front' | 'projects' | 'study' | 'logs';

/** 지면 순서 — 면 번호가 페이지 넘김 방향(앞/뒤)도 결정합니다 */
export const SECTIONS: { key: SectionKey; no: number; label: string; en: string; href: string }[] = [
  { key: 'front', no: 1, label: '대문', en: 'Front Page', href: '/' },
  { key: 'projects', no: 2, label: '프로젝트', en: 'Projects', href: '/projects' },
  { key: 'study', no: 3, label: '학습', en: 'Study', href: '/study' },
  { key: 'logs', no: 4, label: '기록', en: 'Logs', href: '/logs' },
];

export const sectionOf = (key: SectionKey) => SECTIONS.find((s) => s.key === key)!;

/** '~로/~으로' 조사 — 받침 없음·ㄹ 받침이면 '로' (대문으로 · 프로젝트로 · 학습으로) */
export function ro(word: string) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  if (c < 0 || c > 11171) return '로';
  const jong = c % 28;
  return jong === 0 || jong === 8 ? '로' : '으로';
}

const TZ = 'Asia/Seoul';
const fullFmt = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full', timeZone: TZ });
const partsFmt = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: TZ });

/** 2026년 11월 27일 금요일 */
export const fullDate = (d: Date) => fullFmt.format(d);

/** 2026.11.27 */
export const shortDate = (d: Date) => partsFmt.format(d).replaceAll('-', '.');

/** <time datetime> 용 YYYY-MM-DD */
export const isoDate = (d: Date) => partsFmt.format(d);

/** 'WEEK 04' → 4, 없으면 Infinity (정렬 시 뒤로) */
export const weekNumber = (week?: string) => {
  const m = week?.match(/\d+/);
  return m ? Number(m[0]) : Number.POSITIVE_INFINITY;
};

export const daysSince = (from: string, to: Date) =>
  Math.max(1, Math.floor((to.valueOf() - new Date(`${from}T00:00:00+09:00`).valueOf()) / 86_400_000) + 1);

/** 프로젝트 폴더 기준 상대경로(./file)를 공개 URL로 변환 */
export const resolveFolderUrl = (raw: string | undefined, base: string) => {
  if (!raw) return undefined;
  if (raw.startsWith('./')) return `${base}/${raw.slice(2)}`;
  return raw;
};
