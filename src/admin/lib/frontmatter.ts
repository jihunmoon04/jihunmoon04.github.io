/**
 * frontmatter 편집 — 모르는 필드, 주석, 따옴표 모양, 줄 순서를 그대로 두고 바뀐 값만 고친다.
 *
 * 1. 파일을 BOM / 여는 --- / YAML / 닫는 --- / 본문으로 나누고, 손대지 않으면 바이트 그대로 다시 붙인다.
 * 2. 값을 바꿀 때는 YAML을 파싱해 그 키의 값 위치(range)만 새 글자로 갈아 끼운다.
 *    한 줄짜리가 아니거나(블록 목록 등) 갈아 끼운 결과가 이상하면 yaml 문서 API로 전체를 다시 쓴다.
 */
import { Document, isMap, isScalar, isSeq, parseDocument, stringify, type Pair, type Scalar } from 'yaml';

export type Eol = '\n' | '\r\n';

export interface SplitDoc {
  bom: string;
  hasFm: boolean;
  /** 여는 줄 '---\n' (원본 그대로) */
  open: string;
  /** YAML 본문 — 편집용으로 항상 LF */
  fm: string;
  /** YAML 뒤의 줄바꿈 + '---' + 줄바꿈 (원본 그대로) */
  close: string;
  /** 본문 — 편집용으로 항상 LF */
  body: string;
  eol: Eol;
}

const FM_RE = /^(﻿?)(---[ \t]*\r?\n)([\s\S]*?)(\r?\n---[ \t]*(?:\r?\n|$))/;
const EMPTY_FM_RE = /^(﻿?)(---[ \t]*\r?\n)(---[ \t]*(?:\r?\n|$))/;

const toLf = (s: string) => s.replace(/\r\n/g, '\n');

export function splitDoc(src: string): SplitDoc {
  const eol: Eol = src.includes('\r\n') ? '\r\n' : '\n';
  const empty = EMPTY_FM_RE.exec(src);
  if (empty) {
    return { bom: empty[1], hasFm: true, open: empty[2], fm: '', close: empty[3], body: toLf(src.slice(empty[0].length)), eol };
  }
  const m = FM_RE.exec(src);
  if (!m) {
    const bom = src.startsWith('﻿') ? '﻿' : '';
    return { bom, hasFm: false, open: '', fm: '', close: '', body: toLf(src.slice(bom.length)), eol };
  }
  return { bom: m[1], hasFm: true, open: m[2], fm: toLf(m[3]), close: m[4], body: toLf(src.slice(m[0].length)), eol };
}

/** 나눈 조각을 원래 줄바꿈으로 다시 붙인다 */
export function joinDoc(d: SplitDoc): string {
  const withEol = (s: string) => (d.eol === '\r\n' ? s.replace(/\r?\n/g, '\r\n') : s);
  if (!d.hasFm) return d.bom + withEol(d.body);
  if (d.fm === '' && !/\r?\n---/.test(d.close)) return d.bom + d.open + d.close + withEol(d.body);
  const close = d.close || `${d.eol}---${d.eol}`;
  return d.bom + (d.open || `---${d.eol}`) + withEol(d.fm) + close + withEol(d.body);
}

/** 새 파일용 */
export function newDoc(fm: string, body: string): SplitDoc {
  return { bom: '', hasFm: true, open: '---\n', fm: fm.replace(/\n+$/, ''), close: '\n---\n', body, eol: '\n' };
}

export interface ParsedFm {
  ok: boolean;
  errors: string[];
  data: Record<string, unknown>;
  doc: Document | null;
  /** 맨 위 키 순서 */
  keys: string[];
}

export function parseFm(fm: string): ParsedFm {
  if (!fm.trim()) return { ok: true, errors: [], data: {}, doc: new Document({}), keys: [] };
  const doc = parseDocument(fm, { prettyErrors: true });
  const errors = doc.errors.map((e) => e.message.split('\n')[0]);
  if (errors.length) return { ok: false, errors, data: {}, doc: null, keys: [] };
  if (doc.contents !== null && !isMap(doc.contents)) {
    return { ok: false, errors: ['frontmatter는 "키: 값" 목록이어야 합니다.'], data: {}, doc: null, keys: [] };
  }
  const data = (doc.toJS() ?? {}) as Record<string, unknown>;
  const keys = isMap(doc.contents) ? doc.contents.items.map((p) => String(isScalar(p.key) ? p.key.value : p.key)) : [];
  return { ok: true, errors: [], data, doc, keys };
}

/* ------------------------------------------------------------ 값 → YAML 글자 */
type Style = 'PLAIN' | 'QUOTE_SINGLE' | 'QUOTE_DOUBLE' | undefined;

const LINE_SEPARATORS = [String.fromCharCode(0x2028), String.fromCharCode(0x2029)];
const hasControl = (s: string) => /[\x00-\x1f\x7f]/.test(s) || LINE_SEPARATORS.some((c) => s.includes(c));
const single = (s: string) => `'${s.replace(/'/g, "''")}'`;

export function formatScalar(value: unknown, style?: Style): string {
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value === null || value === undefined) return "''";
  const s = String(value);
  if (hasControl(s)) return JSON.stringify(s);
  if (style === 'QUOTE_DOUBLE') return JSON.stringify(s);
  if (style === 'PLAIN') {
    const out = stringify(s, { lineWidth: 0 }).replace(/\n$/, '');
    // 한 줄로 끝나고, 다시 읽어도 같은 문자열이면 그대로
    if (!out.includes('\n')) return out;
    return single(s);
  }
  return single(s);
}

export function formatValue(value: unknown, like?: { style?: Style; itemStyle?: Style }): string {
  if (Array.isArray(value)) {
    return `[${value.map((v) => formatScalar(v, like?.itemStyle ?? 'QUOTE_SINGLE')).join(', ')}]`;
  }
  return formatScalar(value, like?.style);
}

/** 날짜 필드 값은 따옴표 없이 (템플릿과 같은 모양: date: 2026-12-21) */
export const isPlainDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/* ------------------------------------------------------------ 키 하나 바꾸기 */
function findPair(doc: Document, key: string): Pair | undefined {
  if (!isMap(doc.contents)) return undefined;
  return doc.contents.items.find((p) => (isScalar(p.key) ? String(p.key.value) : String(p.key)) === key) as Pair | undefined;
}

function styleOf(node: unknown): { style?: Style; itemStyle?: Style } {
  if (isScalar(node)) return { style: (node as Scalar).type as Style };
  if (isSeq(node)) {
    const first = node.items.find((i) => isScalar(i));
    return { itemStyle: first ? ((first as Scalar).type as Style) : undefined };
  }
  return {};
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * fm 글자에서 key의 값을 value로 바꾼다. value가 undefined면 키를 지운다.
 * 반환값은 새 fm 글자 (LF). 파싱할 수 없는 fm이면 예외.
 */
export function setField(fm: string, key: string, value: unknown, opts: { plain?: boolean } = {}): string {
  const parsed = parseFm(fm);
  if (!parsed.ok || !parsed.doc) throw new Error(parsed.errors[0] ?? 'frontmatter를 읽을 수 없습니다.');
  const doc = parsed.doc;
  const pair = findPair(doc, key);
  const want = value === undefined ? undefined : value;
  const verify = (next: string) => {
    const p = parseFm(next);
    if (!p.ok) return false;
    if (want === undefined) return !(key in p.data) && sameOthers(parsed.data, p.data, key);
    return sameJson(p.data[key], want) && sameOthers(parsed.data, p.data, key);
  };

  // 1) 지우기: 그 키가 차지한 줄만 뺀다
  if (want === undefined) {
    if (!pair) return fm;
    const start = (pair.key as Scalar)?.range?.[0];
    const end = (pair.value as Scalar | null)?.range?.[2] ?? (pair.key as Scalar)?.range?.[2];
    if (typeof start === 'number' && typeof end === 'number') {
      const lineStart = fm.lastIndexOf('\n', start - 1) + 1;
      let lineEnd = fm.indexOf('\n', Math.max(end - 1, start));
      lineEnd = lineEnd === -1 ? fm.length : lineEnd + 1;
      if (fm.slice(lineStart, start).trim() === '') {
        const next = (fm.slice(0, lineStart) + fm.slice(lineEnd)).replace(/\n$/, '');
        if (verify(next)) return next;
      }
    }
    doc.delete(key);
    return serialize(doc);
  }

  // 2) 바꾸기: 한 줄짜리 값이면 그 자리만 바꾼다
  if (pair && pair.value) {
    const node = pair.value as Scalar;
    const range = node.range;
    const isFlowOrScalar = isScalar(node) || ((isSeq(node) || isMap(node)) && (node as { flow?: boolean }).flow);
    if (range && isFlowOrScalar && !fm.slice(range[0], range[1]).includes('\n')) {
      const like = styleOf(node);
      if (opts.plain && isScalar(node)) like.style = 'PLAIN';
      const text = formatValue(want, like);
      const next = fm.slice(0, range[0]) + text + fm.slice(range[1]);
      if (verify(next)) return next;
    }
  }

  // 3) 새 키: 맨 끝에 한 줄 추가
  if (!pair) {
    const text = formatValue(want, { style: opts.plain ? 'PLAIN' : undefined });
    const base = fm.replace(/\n+$/, '');
    const next = base ? `${base}\n${key}: ${text}` : `${key}: ${text}`;
    if (verify(next)) return next;
  }

  // 4) 그 밖: 문서 API로 다시 쓰기 (주석과 순서는 유지, 모양은 조금 바뀔 수 있음)
  const node = doc.createNode(want);
  if (isSeq(node)) node.flow = true;
  doc.set(key, node);
  return serialize(doc);
}

function sameOthers(a: Record<string, unknown>, b: Record<string, unknown>, except: string) {
  const ka = Object.keys(a).filter((k) => k !== except);
  const kb = Object.keys(b).filter((k) => k !== except);
  return ka.length === kb.length && ka.every((k) => sameJson(a[k], b[k]));
}

export function serialize(doc: Document): string {
  return doc
    .toString({
      lineWidth: 0,
      defaultStringType: 'QUOTE_SINGLE',
      defaultKeyType: 'PLAIN',
      flowCollectionPadding: false,
    })
    .replace(/\n+$/, '');
}

/** 여러 값을 차례로 바꾼다 (undefined면 지움). 같은 값은 건드리지 않는다 */
export function setFields(fm: string, values: Record<string, unknown>, plainKeys: string[] = []): string {
  let out = fm;
  const current = parseFm(fm).data;
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined ? !(k in current) : sameJson(current[k], v)) continue;
    out = setField(out, k, v, { plain: plainKeys.includes(k) || isPlainDate(v) });
  }
  return out;
}
