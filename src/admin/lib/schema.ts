/**
 * 영역별 메타데이터 입력 칸과 검증 — src/content.config.ts의 스키마와 맞춘다.
 * 스키마에 맞지 않는 값은 사이트 빌드를 깨뜨리므로(배포 실패) 저장 전에 막는다.
 * 스키마에 없는 키(예: 노트의 category)는 사이트가 무시하므로 그대로 보존만 한다.
 */
import { BACKDROPS, backdropIds } from '../../lib/backdrops.ts';
import { STATUS_LABEL } from '../../lib/site.ts';
import type { Section } from './paths.ts';

export type FieldType = 'text' | 'textarea' | 'date' | 'tags' | 'select' | 'number' | 'checkbox' | 'url' | 'image';

export interface Option {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: Option[];
  /** 체크박스 등에서 키가 없을 때의 값 (스키마 기본값) */
  fallback?: unknown;
  /** 좁은 칸 */
  half?: boolean;
}

export interface SchemaContext {
  series: Option[];
}

const backdropOptions: Option[] = [
  { value: '', label: '기본값 (시리즈·사이트 설정)' },
  ...backdropIds.map((id) => ({ value: id, label: `${BACKDROPS[id].name} (${id})` })),
];

const statusOptions: Option[] = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label: `${label} (${value})` }));

export function fieldsFor(section: Section, ctx: SchemaContext): FieldDef[] {
  if (section === 'posts') {
    return [
      { key: 'title', label: '제목', type: 'text', required: true },
      { key: 'date', label: '날짜', type: 'date', required: true, half: true },
      {
        key: 'series',
        label: '시리즈',
        type: 'select',
        half: true,
        options: [{ value: '', label: '없음' }, ...ctx.series],
        help: '시리즈 목록은 src/content/series.json에서 관리합니다.',
      },
      { key: 'summary', label: '요약', type: 'textarea', placeholder: '목록과 검색 결과에 보일 한두 문장' },
      { key: 'tags', label: '태그', type: 'tags', placeholder: '입력 후 Enter' },
      { key: 'backdrop', label: '배경', type: 'select', options: backdropOptions, half: true },
      { key: 'cover', label: '목록 썸네일', type: 'image', half: true, placeholder: './figures/cover.webp', help: '없으면 시리즈 색으로 자동' },
    ];
  }
  if (section === 'projects') {
    return [
      { key: 'title', label: '제목', type: 'text', required: true },
      { key: 'tagline', label: '한 줄 소개', type: 'textarea' },
      { key: 'status', label: '상태', type: 'select', options: statusOptions, half: true, fallback: 'IN PROGRESS' },
      { key: 'period', label: '기간', type: 'text', half: true, placeholder: '2026.09 — 진행 중' },
      { key: 'role', label: '맡은 역할', type: 'text', half: true, placeholder: '기획 · 백엔드' },
      { key: 'docType', label: '문서 종류', type: 'text', half: true, placeholder: 'DEVLOG' },
      { key: 'stack', label: '기술 스택', type: 'tags' },
      { key: 'repoUrl', label: '저장소 주소', type: 'url', half: true },
      { key: 'demoUrl', label: '데모 주소', type: 'url', half: true },
      { key: 'slideUrl', label: '발표자료', type: 'text', half: true, placeholder: './slides.html' },
      { key: 'updatedAt', label: '수정일', type: 'date', half: true },
      { key: 'order', label: '순서', type: 'number', half: true, fallback: 99 },
      { key: 'featured', label: '홈에 소개', type: 'checkbox', half: true, fallback: true },
      { key: 'backdrop', label: '배경', type: 'select', options: backdropOptions, half: true },
      { key: 'cover', label: '대표 이미지', type: 'image', half: true, placeholder: './figures/cover.webp' },
    ];
  }
  return [
    { key: 'title', label: '제목', type: 'text', required: true },
    { key: 'summary', label: '요약', type: 'textarea' },
    { key: 'course', label: '과목 이름', type: 'text', half: true },
    { key: 'courseSlug', label: '과목 폴더', type: 'text', half: true },
    { key: 'week', label: '주차·순서', type: 'text', half: true, placeholder: '03' },
    { key: 'updatedAt', label: '수정일', type: 'date', half: true },
    { key: 'tags', label: '태그', type: 'tags' },
    { key: 'backdrop', label: '배경', type: 'select', options: backdropOptions, half: true },
  ];
}

/** 이 영역 스키마가 아는 키 (나머지는 '기타 필드'로 보존) */
export function knownKeys(section: Section): Set<string> {
  const keys = fieldsFor(section, { series: [] }).map((f) => f.key);
  if (section !== 'archive') keys.push('draft');
  return new Set(keys);
}

const isDate = (v: unknown) => (typeof v === 'string' || v instanceof Date) && !Number.isNaN(new Date(v as string).valueOf());
const isStrArray = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');

export interface Check {
  errors: string[];
  warnings: string[];
}

/**
 * @param publishing 글을 발행하려는 중인지 (요약 등 권장 사항 안내)
 */
export function validate(section: Section, data: Record<string, unknown>, ctx: SchemaContext, publishing = false): Check {
  const errors: string[] = [];
  const warnings: string[] = [];
  const str = (k: string, label: string, required = false) => {
    const v = data[k];
    if (v === undefined || v === null) {
      if (required) errors.push(`${label}을(를) 입력하세요.`);
    } else if (typeof v !== 'string') errors.push(`${label}은(는) 문자열이어야 합니다.`);
    else if (required && !v.trim()) errors.push(`${label}을(를) 입력하세요.`);
  };
  const date = (k: string, label: string, required = false) => {
    if (data[k] === undefined || data[k] === null || data[k] === '') {
      if (required) errors.push(`${label}을(를) 입력하세요.`);
    } else if (!isDate(data[k])) errors.push(`${label} 형식이 올바르지 않습니다 (예: 2026-12-21).`);
  };
  const strArray = (k: string, label: string) => {
    if (data[k] !== undefined && !isStrArray(data[k])) errors.push(`${label}은(는) 문자열 목록이어야 합니다.`);
  };
  const enumOf = (k: string, label: string, values: readonly string[]) => {
    if (data[k] !== undefined && !values.includes(data[k] as string)) errors.push(`${label} 값 '${String(data[k])}'은(는) 쓸 수 없습니다.`);
  };

  str('title', '제목', true);
  enumOf('backdrop', '배경', backdropIds);
  if (section !== 'archive' && data.draft !== undefined && typeof data.draft !== 'boolean') errors.push('draft는 true/false여야 합니다.');

  if (section === 'posts') {
    date('date', '날짜', true);
    str('summary', '요약');
    strArray('tags', '태그');
    str('cover', '목록 썸네일');
    if (data.series !== undefined) {
      if (typeof data.series !== 'string') errors.push('시리즈는 문자열이어야 합니다.');
      else if (ctx.series.length && !ctx.series.some((s) => s.value === data.series)) {
        errors.push(`시리즈 '${data.series}'가 series.json에 없습니다 (빌드가 실패합니다).`);
      }
    }
    if (publishing && !String(data.summary ?? '').trim()) warnings.push('요약이 비어 있습니다. 목록에 빈 칸으로 보입니다.');
    if (isDate(data.date) && new Date(data.date as string).valueOf() > Date.now() + 36 * 3600 * 1000) {
      warnings.push('날짜가 미래입니다.');
    }
  } else if (section === 'projects') {
    for (const [k, l] of [['tagline', '한 줄 소개'], ['role', '역할'], ['cover', '대표 이미지'], ['period', '기간'], ['repoUrl', '저장소 주소'], ['demoUrl', '데모 주소'], ['slideUrl', '발표자료'], ['docType', '문서 종류']] as const) {
      str(k, l);
    }
    enumOf('status', '상태', Object.keys(STATUS_LABEL));
    strArray('stack', '기술 스택');
    if (data.featured !== undefined && typeof data.featured !== 'boolean') errors.push('홈에 소개는 true/false여야 합니다.');
    if (data.order !== undefined && (typeof data.order !== 'number' || !Number.isFinite(data.order))) errors.push('순서는 숫자여야 합니다.');
    date('updatedAt', '수정일');
  } else {
    for (const [k, l] of [['course', '과목 이름'], ['courseSlug', '과목 폴더'], ['week', '주차'], ['summary', '요약']] as const) str(k, l);
    date('updatedAt', '수정일');
    strArray('tags', '태그');
  }
  return { errors, warnings };
}
