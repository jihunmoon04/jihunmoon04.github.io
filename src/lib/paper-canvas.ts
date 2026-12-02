/**
 * 종이 한 장(<canvas>)으로 그리는 면 이동 연출 — 넘김(곡면) · 지면 확대/축소 · 초점 맞춤.
 *
 * - 화면 위 층(.pt-layer)에 <canvas class="pt-canvas"> 딱 하나. 쉴 때는 display: none(합성 층 0개), 누를 수 없음
 * - 면 그림은 실제 DOM을 복제하지 않고, 화면 밖 2D 캔버스에 '뭉개진 신문 판면(그리킹)'으로 1~2ms 안에 그림
 *   (지금 표지는 덩어리들의 실제 자리를 한 번에 읽어 실루엣을 1:1로 맞춤). 색은 문서의 CSS 변수(주간/야간)를 따름
 * - 그리기는 WebGL1(곡면 메시 · 원근 · 음영 · 바닥 그림자 · 뒷면 비침)이 기본, 안 되거나 컨텍스트를 잃으면 2D 캔버스로 같은 장면
 * - 시간 기준으로 그려서 문서 교체 등으로 프레임이 밀려도 느려지지 않고 따라잡음
 * - 세대 번호(runId): 새 연출이 시작되면 이전 연출은 그 자리에서 끝남(약속은 false로 풀림)
 *
 * 펼친 지면의 기사 상자 격자(slotsFor)와 카메라(camArrive · camBlock · zoomCam)는 여기 하나만 두어
 * 지면 그림과 확대 카메라가 정확히 같은 좌표를 씀. 읽기 단 폭(--C · --pw)도 readingCol 하나로 src/lib/spread.ts와 공유.
 */

export type Box = { x: number; y: number; w: number; h: number; face: 0 | 1 };
export type Cam = { x: number; y: number; z: number };

/* ------------------------------------------------------------------ 연출 시간 */
export const LEAF = 480; // 표지 → 속지 · 표지끼리 한 장
export const LEAF_BACK = 460; // 속지 → 표지 (물러난 뒤 바로)
export const LEAF_NARROW = 420; // 좁은 화면
export const STAG = 65; // 여러 장일 때 다음 장이 뒤따르는 간격
export const MAX_LEAVES = 3;
export const HOLD = 60; // 내려앉은 뒤 고른 상자를 표시하는 시간
export const ZOOM_IN = 360;
export const ZOOM_OUT = 320;
export const FOCUS = 140; // 확대 끝에 캔버스가 걷히며 실제 기사가 초점 맞듯 드러나는 시간
export const FADE_COVER = 70; // 표지에서 출발할 때 실루엣이 겹쳐 나타나는 시간
export const FADE_ZOOM = 80; // 속지에서 떠날 때 확대된 지면이 나타나는 시간
export const LAND_FADE = 130; // 내려앉은 뒤 걷히는 시간
const BEND = 48; // 끝단이 접히는 선보다 앞서 도는 최대 각도
const XFADE = 160; // 도착 면이 실제 모습으로 바뀔 때 겹쳐 바뀌는 시간
const MAX_LIFE = 6000; // 무슨 일이 있어도 캔버스가 이보다 오래 화면에 남지 않음

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (d: number) => (d * Math.PI) / 180;

/* ================================================================ 공유 수학 */
const MAX_COL = 820;
/** 읽기 단: 가운데 단 폭 C와 양옆 여백 pw (속지 레이아웃 · 지면 카메라가 함께 씀) */
export function readingCol(W: number) {
  const pmin = W < 640 ? 42 : 72;
  const C = Math.max(160, Math.min(W - 2 * pmin, MAX_COL));
  return { C, pw: (W - C) / 2 };
}

/**
 * 기사 상자 틀 — 한 면을 4단으로 나눈 신문 격자 [면, 시작 단, 단 수, y, h] (y·h는 면 내용 칸 높이 비율).
 * 첫 칸이 머리기사(2단). 기사보다 칸이 많으면 남는 칸은 장식, 기사가 더 많으면 큰 칸부터 반씩 나눔.
 */
const TEMPLATE: [0 | 1, number, number, number, number][] = [
  [0, 0, 2, 0, 0.56],
  [0, 2, 1, 0, 0.56],
  [0, 3, 1, 0, 0.56],
  [0, 0, 1, 0.58, 0.42],
  [0, 1, 1, 0.58, 0.42],
  [0, 2, 2, 0.58, 0.42],
  [1, 0, 2, 0, 0.45],
  [1, 2, 1, 0, 0.45],
  [1, 3, 1, 0, 0.45],
  [1, 0, 1, 0.47, 0.53],
  [1, 1, 1, 0.47, 0.53],
  [1, 2, 1, 0.47, 0.53],
  [1, 3, 1, 0.47, 0.53],
];

export function slotsFor(n: number, faceW: number, faceH: number) {
  const padX = faceW * 0.035;
  const head = clamp(faceH * 0.085, 34, 92);
  const foot = clamp(faceH * 0.035, 16, 36);
  const top = head + faceH * 0.022;
  const cw = faceW - padX * 2;
  const ch = faceH - top - foot - faceH * 0.02;
  const gap = cw * 0.02;
  const col = (cw - gap * 3) / 4;
  let boxes: Box[] = TEMPLATE.map(([face, c, span, y, h]) => ({
    face,
    x: face * faceW + padX + c * (col + gap),
    y: top + y * ch,
    w: span * col + (span - 1) * gap,
    h: h * ch,
  }));
  // 기사가 칸보다 많으면 머리기사를 뺀 가장 큰 칸을 긴 쪽으로 반씩 나눔
  while (boxes.length < n) {
    let k = 1;
    for (let i = 2; i < boxes.length; i++) if (boxes[i].w * boxes[i].h > boxes[k].w * boxes[k].h) k = i;
    const b = boxes[k];
    const halves: Box[] =
      b.w > b.h * 1.1
        ? [
            { ...b, w: (b.w - gap) / 2 },
            { ...b, x: b.x + (b.w + gap) / 2, w: (b.w - gap) / 2 },
          ]
        : [
            { ...b, h: (b.h - gap) / 2 },
            { ...b, y: b.y + (b.h + gap) / 2, h: (b.h - gap) / 2 },
          ];
    boxes.splice(k, 1, ...halves);
  }
  const [lead, ...rest] = boxes;
  rest.sort((a, b) => a.face - b.face || a.y - b.y || a.x - b.x);
  boxes = [lead, ...rest];
  return { boxes, head, foot, padX };
}

/** 표지 자리: 지면(화면 2배 폭이 아니라 화면 전체 = 왼쪽 면 | 오른쪽 면)이 화면에 꼭 맞음 */
export const camArrive = (W: number, H: number): Cam => ({ x: W / 2, y: H / 2, z: 1 });
/** 기사 상자 b의 머리가 읽기 화면의 머리와 같은 크기·자리에 오는 카메라 (상자 왼쪽 = 읽기 단 왼쪽, 상자 위 = 화면 위) */
export function camBlock(b: Box, W: number, H: number): Cam {
  const { C, pw } = readingCol(W);
  const z = C / b.w;
  return { x: b.x + (W / 2 - pw) / z, y: b.y + H / 2 / z, z };
}
/** 확대 비율은 지수로, 자리는 화면에서 고르게 움직이도록 보간 */
export function zoomCam(a: Cam, b: Cam, e: number): Cam {
  if (Math.abs(a.z - b.z) < 1e-6) return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: a.z };
  const z = a.z * Math.pow(b.z / a.z, e);
  const w = (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z);
  return { x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), z };
}

/** cubic-bezier(x1, y1, x2, y2) */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t;
  const Y = (t: number) => ((ay * t + by) * t + cy) * t;
  return (x: number) => {
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 20; k++) {
      const m = (lo + hi) / 2;
      if (X(m) < x) lo = m;
      else hi = m;
    }
    return Y((lo + hi) / 2);
  };
}
/** 천천히 들렸다가 가속하고, 부드럽게 내려앉음 */
const easeTurn = bezier(0.45, 0.02, 0.26, 1);
/** 확대: 넘김이 내려앉은 직후라 너무 느리게 출발하지 않고, 끝은 부드럽게 */
export const easeZoomIn = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
/** 축소: 끝에서 완전히 멈추기 직전 넘김이 이어받도록 끝을 덜 늦춤 */
export const easeZoomOut = (t: number) => 1 - Math.pow(1 - t, 2.2);

/* ================================================================ 면 그림 (화면 밖 2D 캔버스) */
type Pal = { paper: string; paper2: string; paper3: string; ink: string; ink2: string; muted: string; rule: string; soft: string; faint: string; night: boolean };
let pal: Pal | null = null;
function palette(): Pal {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string, d: string) => cs.getPropertyValue(n).trim() || d;
  return {
    paper: v('--paper', '#f4f1ea'),
    paper2: v('--paper-2', '#e9e5dc'),
    paper3: v('--paper-3', '#dcd7cc'),
    ink: v('--ink', '#141312'),
    ink2: v('--ink-2', '#3a3835'),
    muted: v('--muted', '#6e6a63'),
    rule: v('--rule', '#141312'),
    soft: v('--rule-soft', 'rgba(20,19,18,.18)'),
    faint: v('--rule-faint', 'rgba(20,19,18,.08)'),
    night: document.documentElement.dataset.theme === 'night',
  };
}
const P = () => (pal ??= palette());

const F_HEAD = "'Anton', 'Black Han Sans', Impact, sans-serif";
const F_DISP = "'Playfair Display', 'Noto Serif KR', Georgia, serif";
const F_SERIF = "'Noto Serif KR', 'Playfair Display', Georgia, serif";
const F_MONO = "'JetBrains Mono', ui-monospace, monospace";
const F_KO = "'Black Han Sans', 'Noto Sans KR', sans-serif";

/** 종이 그레인 · 망점 무늬 (색 조합마다 한 번만 만듦) */
let tiles: { key: string; grain: HTMLCanvasElement; dots: HTMLCanvasElement } | null = null;
function patternTiles(p: Pal) {
  const key = p.paper + p.ink;
  if (tiles?.key === key) return tiles;
  const grain = document.createElement('canvas');
  grain.width = grain.height = 96;
  const g = grain.getContext('2d')!;
  const img = g.createImageData(96, 96);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const c = p.night ? 255 : 0;
  for (let i = 0; i < img.data.length; i += 4) {
    const r = rnd();
    img.data[i] = img.data[i + 1] = img.data[i + 2] = c;
    img.data[i + 3] = r > 0.62 ? Math.round((r - 0.62) * (p.night ? 40 : 70)) : 0;
  }
  g.putImageData(img, 0, 0);
  const dots = document.createElement('canvas');
  dots.width = dots.height = 6;
  const d = dots.getContext('2d')!;
  d.fillStyle = p.ink;
  d.globalAlpha = 0.55;
  d.beginPath();
  d.arc(1.5, 1.5, 1.15, 0, Math.PI * 2);
  d.arc(4.5, 4.5, 1.15, 0, Math.PI * 2);
  d.fill();
  tiles = { key, grain, dots };
  return tiles;
}

/** 면 그림의 해상도: 화면보다 거칠게(최대 1200×760, 화면 배율 0.5~1의 0.75배) */
const texScale = (W: number, H: number) => Math.min(1200 / W, 760 / H, clamp(devicePixelRatio || 1, 0.5, 1) * 0.75);

type Pen = { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; p: Pal; W: number; H: number };
function sheet(W: number, H: number): Pen {
  const p = P();
  const s = texScale(W, H);
  const cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(W * s));
  cv.height = Math.max(2, Math.round(H * s));
  const g = cv.getContext('2d', { alpha: false })!;
  g.fillStyle = p.paper;
  g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = g.createPattern(patternTiles(p).grain, 'repeat')!;
  g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(s, 0, 0, s, 0, 0);
  g.textBaseline = 'alphabetic';
  return { cv, g, p, W, H };
}

function mulberry(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
/** 3px 이중선 */
const dbl = (g: CanvasRenderingContext2D, x: number, y: number, w: number, c: string) => {
  rect(g, x, y, w, 1, c);
  rect(g, x, y + 2.4, w, 1, c);
};
/** 가로 활자 줄무늬 (문단 끝 줄은 짧게) */
function greek(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string, lh: number, seed: number) {
  if (w < 4 || h < lh) return;
  const r = mulberry(seed);
  g.fillStyle = c;
  const bar = Math.max(1, lh * 0.42);
  let left = 3 + Math.floor(r() * 6);
  for (let yy = y; yy + bar <= y + h; yy += lh) {
    const end = --left <= 0;
    g.fillRect(x, yy, w * (end ? 0.3 + r() * 0.45 : 0.9 + r() * 0.1), bar);
    if (end) left = 3 + Math.floor(r() * 7);
  }
}
/** 망점 도판: 회색 바탕 + 망점 + 둥근 밝은 부분(달) */
function plate(g: CanvasRenderingContext2D, p: Pal, x: number, y: number, w: number, h: number) {
  if (w < 2 || h < 2) return;
  rect(g, x, y, w, h, p.paper3);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.globalAlpha = 0.45;
  g.fillStyle = g.createPattern(patternTiles(p).dots, 'repeat')!;
  g.fillRect(x, y, w, h);
  g.globalAlpha = 0.55;
  const R = Math.min(w, h) * 0.32;
  const gr = g.createRadialGradient(x + w * 0.55, y + h * 0.5, R * 0.2, x + w * 0.55, y + h * 0.5, R);
  gr.addColorStop(0, p.paper3);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(x, y, w, h);
  g.restore();
  g.globalAlpha = 1;
}
/** 글자를 rect 폭에 맞춰 (넘치면 줄임) */
function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, family: string, weight: string, c: string, align: CanvasTextAlign = 'left', maxW = Infinity) {
  g.font = `${weight} ${size}px ${family}`;
  const w = g.measureText(s).width;
  if (w > maxW && w > 0) g.font = `${weight} ${(size * maxW) / w}px ${family}`;
  g.fillStyle = c;
  g.textAlign = align;
  g.fillText(s, x, y);
  g.textAlign = 'left';
}
/** 굵은 제목 글자를 폭에 맞춰 줄바꿈 (최대 lines줄, 넘치면 …) */
function wrap(g: CanvasRenderingContext2D, s: string, x: number, y: number, w: number, size: number, lh: number, lines: number, c: string) {
  g.font = `900 ${size}px ${F_SERIF}`;
  g.fillStyle = c;
  const out: string[] = [];
  let line = '';
  for (const ch of [...s]) {
    if (g.measureText(line + ch).width > w && line) {
      out.push(line);
      line = ch.trim() ? ch : '';
      if (out.length === lines) break;
    } else line += ch;
  }
  if (out.length < lines && line) out.push(line);
  else if (out.length === lines) out[lines - 1] = out[lines - 1].replace(/.$/, '…');
  out.forEach((t, i) => g.fillText(t, x, y + size + i * lh));
  return out.length * lh;
}
/** 굵은 잉크 막대(제목 줄) */
function bars(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lh: number, c: string, seed: number) {
  const r = mulberry(seed);
  const n = Math.max(1, Math.round(h / lh));
  const step = h / n;
  g.fillStyle = c;
  for (let i = 0; i < n; i++) g.fillRect(x, y + i * step + step * 0.18, w * (i === n - 1 && n > 1 ? 0.45 + r() * 0.35 : 0.82 + r() * 0.18), step * 0.62);
}

/** 그림 캐시 (같은 화면 크기 · 같은 색에서 다시 그리지 않음, LRU 최대 6장) */
const CACHE_MAX = 6;
const cache = new Map<string, HTMLCanvasElement>();
if (typeof document !== 'undefined') document.fonts?.ready.then(() => cache.clear());
if (typeof addEventListener !== 'undefined') addEventListener('resize', () => cache.clear(), { passive: true });
function cached(key: string, make: () => HTMLCanvasElement) {
  const k = `${key}|${P().paper}`;
  let c = cache.get(k);
  if (c) {
    cache.delete(k);
    cache.set(k, c);
  } else {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
    cache.set(k, (c = make()));
  }
  return c;
}

/* ---------- 지금 표지: 덩어리 자리를 한 번에 읽어 같은 실루엣으로 ---------- */
const LIVE =
  '.mh-strip, .masthead, .mh-compact, .nameplate .the, .nameplate .name, .mh-compact .meta, .banner, .banner-no, .banner-en, .banner h1, .banner-desc, ' +
  '.card, .card-head, .hero-title, .lead-title, .hero-en, .hero-deck, .card-desc, .card-foot, .byline-card, .plate-frame, .items > li, .stats > div, .folio';
const HEADS = new Set(['hero-title', 'lead-title', 'banner-en']);

export function renderCoverLive(W: number, H: number): HTMLCanvasElement {
  const root = document.querySelector<HTMLElement>('.desk .sheet');
  if (!root) return renderCoverGreek(W, H, '', '');
  // 읽기는 몰아서 (사이에 쓰기가 없어 레이아웃은 한 번)
  const sr = root.getBoundingClientRect();
  const items: { el: HTMLElement; r: DOMRect }[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(LIVE)) {
    if (items.length >= 96) break;
    const r = el.getBoundingClientRect();
    if (r.width >= 1 && r.height >= 1 && r.bottom > 0 && r.top < H) items.push({ el, r });
  }
  const lhOf = (el: HTMLElement) => {
    const cs = getComputedStyle(el);
    return parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2 || 24;
  };
  const pen = sheet(W, H);
  const { g, p } = pen;
  g.save();
  g.beginPath();
  g.rect(sr.left, sr.top, sr.width, sr.height);
  g.clip();
  items.forEach(({ el, r }, k) => {
    const c = el.classList;
    const inv = !!el.closest('.card.ink');
    const ink = inv ? p.paper : p.ink;
    const sub = inv ? p.paper : p.ink2;
    const soft = inv ? 'rgba(127,127,127,.45)' : p.soft;
    const { left: x, top: y, width: w, height: h } = r;
    if (c.contains('card')) {
      if (c.contains('ink')) rect(g, x, y, w, h, p.ink);
      else if (c.contains('tint')) rect(g, x, y, w, h, p.paper2);
      else {
        g.strokeStyle = p.ink;
        g.lineWidth = 1.5;
        g.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
      }
    } else if (c.contains('masthead') || c.contains('mh-compact')) dbl(g, x, y + h - 3.4, w, p.rule);
    else if (c.contains('mh-strip')) {
      rect(g, x, y + h - 1, w, 1, p.rule);
      [0, 0.42, 0.78].forEach((f, i) => rect(g, x + w * f, y + h * 0.3, w * (i === 1 ? 0.16 : 0.2), Math.max(2, h * 0.32), p.soft));
    } else if (c.contains('name') || c.contains('the')) {
      const big = c.contains('name');
      const s = (el.textContent || '').trim();
      text(g, big ? s.toUpperCase() : s, x + w / 2, y + h * (big ? 0.86 : 0.8), h / (big ? 0.95 : 0.9), F_DISP, big ? '900' : 'italic 400', p.ink, 'center', w * 1.02);
    } else if (c.contains('meta')) greek(g, x + w * 0.3, y + 2, w * 0.7, h - 2, p.soft, Math.max(6, h / 3), k);
    else if (c.contains('banner')) rect(g, x, y + h - 1, w, 1, p.rule);
    else if (c.contains('banner-no')) rect(g, x + w * 0.1, y + h * 0.12, w * 0.8, h * 0.66, p.ink);
    else if (el.tagName === 'H1' || [...c].some((n) => HEADS.has(n))) bars(g, x, y, w, h, lhOf(el), ink, k * 31);
    else if (c.contains('card-head')) {
      rect(g, x, y + h * 0.22, Math.min(w * 0.48, 160), Math.min(10, h * 0.5), inv ? p.paper : p.muted);
      rect(g, x + w - 44, y + h * 0.3, 44, Math.min(8, h * 0.4), soft);
    } else if (c.contains('plate-frame')) plate(g, p, x, y, w, h);
    else if (el.tagName === 'LI') {
      rect(g, x, y + h * 0.18, w * (0.5 + ((k * 37) % 30) / 100), Math.max(2, h * 0.24), sub);
      rect(g, x, y + h * 0.58, w * (0.3 + ((k * 53) % 35) / 100), Math.max(1.5, h * 0.14), soft);
    } else if (el.parentElement?.classList.contains('stats')) {
      rect(g, x, y + h * 0.1, w * 0.6, h * 0.22, inv ? 'rgba(127,127,127,.6)' : p.muted);
      rect(g, x, y + h * 0.42, w * 0.45, h * 0.48, ink);
    } else if (c.contains('folio')) {
      rect(g, x, y, w, 1, p.rule);
      [0, 0.45, 0.82].forEach((f) => rect(g, x + w * f, y + h * 0.45, w * 0.16, Math.max(2, h * 0.25), p.soft));
    } else greek(g, x, y + 2, w, h - 2, soft, clamp(lhOf(el), 7, 26), k * 7);
  });
  g.restore();
  return pen.cv;
}

/* ---------- 도착·중간 표지 (4단 신문) ---------- */
export function renderCoverGreek(W: number, H: number, no: string, title: string): HTMLCanvasElement {
  return cached(`cover|${W}x${H}|${no}|${title}`, () => {
    const pen = sheet(W, H);
    const { g, p } = pen;
    const px = Math.max(16, W * 0.026);
    const cw = W - px * 2;
    let y = Math.max(14, H * 0.02);
    rect(g, px, y + 10, cw, 1, p.rule);
    greek(g, px, y, cw * 0.18, 8, p.soft, 8, 3);
    y += 18;
    const mast = clamp(Math.min(W * 0.06, H * 0.085), 30, 84);
    text(g, 'THE MOON LEDGER', W / 2, y + mast * 0.92, mast, F_DISP, '900', p.ink, 'center', cw);
    y += mast * 1.1;
    dbl(g, px, y, cw, p.rule);
    y += 14;
    // 배너: 면 번호 + 면 이름
    const bh = clamp(H * 0.1, 44, 96);
    if (no || title) {
      text(g, no.replace('면', ''), px, y + bh * 0.82, bh * 0.95, F_HEAD, '400', p.ink);
      text(g, '면', px + bh * 0.62, y + bh * 0.82, bh * 0.3, F_KO, '400', p.ink);
      text(g, title, px + bh * 1.05, y + bh * 0.78, bh * 0.62, F_KO, '400', p.ink, 'left', cw * 0.6);
    } else bars(g, px, y + bh * 0.1, cw * 0.55, bh * 0.8, bh * 0.8, p.ink, 5);
    y += bh + 8;
    rect(g, px, y, cw, 1, p.rule);
    y += 14;
    // 4단
    const gap = cw * 0.02;
    const col = (cw - gap * 3) / 4;
    const bottom = H - Math.max(18, H * 0.03);
    for (let i = 0; i < 4; i++) {
      const x = px + i * (col + gap);
      let yy = y;
      const box = i === 3;
      if (box) {
        rect(g, x, yy, col, (bottom - yy) * 0.42, p.ink);
        greek(g, x + 12, yy + 14, col - 24, (bottom - yy) * 0.42 - 24, 'rgba(127,127,127,.5)', 9, 90);
        yy += (bottom - yy) * 0.42 + 14;
      }
      if (i === 1) {
        plate(g, p, x, yy, col, (bottom - y) * 0.34);
        yy += (bottom - y) * 0.34 + 10;
      }
      if (i === 0 || i === 2) {
        bars(g, x, yy, col, i === 0 ? 70 : 34, i === 0 ? 35 : 17, p.ink, i + 11);
        yy += (i === 0 ? 70 : 34) + 10;
      }
      g.strokeStyle = p.soft;
      g.lineWidth = 1;
      if (i === 2) g.strokeRect(x + 0.5, yy + 0.5, col - 1, bottom - yy - 1);
      greek(g, x + (i === 2 ? 10 : 0), yy + (i === 2 ? 10 : 0), col - (i === 2 ? 20 : 0), bottom - yy - 20, p.soft, 9, i * 17 + no.length);
    }
    rect(g, px, bottom, cw, 1, p.rule);
    return pen.cv;
  });
}

/* ---------- 펼친 지면 개관 (두 면 × 4단) ---------- */
// 읽기 화면 기사 머리(.sp-head)의 대략적인 세로 자리: 윗줄 아래 선 · 머리 표기 · 제목 위
const HEAD_RULE = 60;
const HEAD_KICK = 84;
const HEAD_TITLE = 113;
export interface SpreadInfo {
  no: string;
  title: string;
  count: number;
  targetIdx: number;
  targetTitle?: string;
}
export function renderSpreadGreek(W: number, H: number, info: SpreadInfo): HTMLCanvasElement {
  const { no, title, count, targetIdx, targetTitle } = info;
  return cached(`spread|${W}x${H}|${no}|${title}|${count}|${targetIdx}|${targetTitle ?? ''}`, () => {
    const pen = sheet(W, H);
    const { g, p } = pen;
    const fw = W / 2;
    const fh = H;
    const { boxes, head, foot, padX } = slotsFor(count, fw, fh);
    const { C } = readingCol(W);
    const iw = fw - padX * 2;
    // 머리: 왼쪽 = 제호 + 면 번호, 오른쪽 = 지면 이름 + 기사 수
    text(g, 'THE MOON LEDGER', padX, head * 0.86, head * 0.55, F_HEAD, '400', p.ink, 'left', iw * 0.8);
    text(g, `${no}면`, fw - padX, head * 0.86, head * 0.14, F_MONO, '400', p.muted, 'right');
    text(g, title, fw + padX, head * 0.84, head * 0.36, F_SERIF, '900', p.ink, 'left', iw * 0.75);
    text(g, `기사 ${count}편`, W - padX, head * 0.86, head * 0.14, F_MONO, '400', p.muted, 'right');
    dbl(g, padX, head - 4, iw, p.rule);
    dbl(g, fw + padX, head - 4, iw, p.rule);
    // 발
    for (const f of [0, 1]) {
      rect(g, f * fw + padX, fh - foot, iw, 1, p.rule);
      text(g, f ? title : 'THE MOON LEDGER', f * fw + padX, fh - foot * 0.35, foot * 0.34, F_MONO, '400', p.muted, 'left', iw * 0.6);
      text(g, `— ${no} —`, f * fw + fw - padX, fh - foot * 0.35, foot * 0.34, F_MONO, '400', p.muted, 'right');
    }
    // 기사 상자
    boxes.forEach((b, k) => {
      const big = b.w > fw * 0.4;
      if (k >= count) return deco(pen, b, k - count, `${no}${k}`);
      rect(g, b.x, b.y, b.w, 2, p.rule);
      let y = b.y + 8;
      if (k === targetIdx && targetTitle) {
        // 고른 기사: 읽기 화면의 머리를 그대로 줄인 자리에 제목 — 확대하면 실제 제목 자리로 들어감
        const sc = b.w / C;
        rect(g, b.x, b.y + HEAD_RULE * sc, b.w, Math.max(0.6, sc), p.rule);
        rect(g, b.x, b.y + HEAD_KICK * sc, b.w * 0.3, Math.max(1.2, 11 * sc), p.muted);
        const fs = Math.min(42, C * 0.075) * sc;
        y = b.y + HEAD_TITLE * sc + wrap(g, targetTitle, b.x, b.y + HEAD_TITLE * sc, b.w, fs, fs * 1.2, 2, p.ink) + 30 * sc;
        greek(g, b.x, y, b.w * 0.8, Math.max(6, 50 * sc), p.ink2, Math.max(3, 28 * sc), k);
        y += Math.max(6, 50 * sc) + 6;
      } else {
        const hh = clamp(b.h * 0.07, 6, big ? 22 : 14);
        bars(g, b.x, y, b.w, hh * (big ? 2 : 1.6), hh * (big ? 1 : 0.8), p.ink, k * 13);
        y += hh * (big ? 2 : 1.6) + 8;
      }
      const bottom = b.y + b.h - 14;
      if (big || b.w * b.h > fw * fh * 0.06) {
        const ph = (bottom - y) * (big ? 0.5 : 0.36);
        plate(g, p, b.x, y, big ? b.w * 0.48 : b.w, ph);
        if (big) {
          greek(g, b.x + b.w * 0.52, y, b.w * 0.48, ph, p.soft, 7, k + 5);
        }
        y += ph + 8;
      }
      const cols = Math.max(1, Math.round(b.w / 150));
      const cg = 8;
      const cwid = (b.w - cg * (cols - 1)) / cols;
      for (let i = 0; i < cols; i++) greek(g, b.x + i * (cwid + cg), y, cwid, bottom - y, p.soft, 7, k * 7 + i);
      text(g, '▶ 계속', b.x + b.w, b.y + b.h - 3, 7, F_MONO, '700', p.ink, 'right');
    });
    // 가운데 접힘선
    const fold = g.createLinearGradient(fw - 18, 0, fw + 18, 0);
    fold.addColorStop(0, 'rgba(0,0,0,0)');
    fold.addColorStop(0.5, 'rgba(0,0,0,.16)');
    fold.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fold;
    g.fillRect(fw - 18, 0, 36, fh);
    return pen.cv;
  });
}
/** 남는 칸: 단신 · 광고 · 검은 상자 · 조용한 활자 무늬 (누를 수 없는 장식) */
function deco({ g, p }: Pen, b: Box, d: number, seed: string) {
  const s = seed.length * 31 + d * 7;
  const kind = d % 4;
  rect(g, b.x, b.y, b.w, 2, p.rule);
  const x = b.x;
  const y = b.y + 10;
  const w = b.w;
  const h = b.h - 18;
  if (kind === 0) {
    rect(g, x, y, Math.min(48, w * 0.3), 6, p.ink);
    for (let yy = y + 16, i = 0; yy + 26 < y + h; yy += 34, i++) {
      rect(g, x, yy, w * (0.6 + ((s + i * 17) % 35) / 100), 6, p.ink2);
      rect(g, x, yy + 11, w * 0.35, 4, p.soft);
      rect(g, x, yy + 25, w, 1, p.faint);
    }
  } else if (kind === 1) {
    g.strokeStyle = p.rule;
    g.lineWidth = 2;
    g.strokeRect(x + 1, y + 1, w - 2, Math.min(h, w * 1.1) - 2);
    const ih = Math.min(h, w * 1.1);
    plate(g, p, x + 10, y + 10, w - 20, ih * 0.42);
    rect(g, x + w * 0.2, y + ih * 0.6, w * 0.6, Math.max(6, ih * 0.07), p.ink);
    rect(g, x + w * 0.3, y + ih * 0.75, w * 0.4, 4, p.soft);
  } else if (kind === 2) {
    const ih = Math.min(h, h * 0.55 + 20);
    rect(g, x, y, w, ih, p.ink);
    rect(g, x + 10, y + 12, w * 0.5, 7, p.paper);
    greek(g, x + 10, y + 28, w - 20, ih - 38, 'rgba(127,127,127,.55)', 9, s);
    greek(g, x, y + ih + 10, w, h - ih - 10, p.soft, 7, s + 1);
  } else greek(g, x, y, w, h, p.faint, 9, s);
}

/* ---------- 좁은 화면: 한 단으로 읽는 기사 판면 ---------- */
export function renderReadingGreek(W: number, H: number, no: string, title: string): HTMLCanvasElement {
  return cached(`read|${W}x${H}|${no}|${title}`, () => {
    const pen = sheet(W, H);
    const { g, p } = pen;
    const { C, pw } = readingCol(W);
    const x = pw;
    rect(g, x, 30, Math.min(120, C * 0.3), 9, p.ink);
    text(g, 'THE MOON LEDGER', x + C / 2, 40, W < 560 ? 12 : 15, F_DISP, '900', p.ink, 'center');
    if (no) text(g, `${no}면`, x + C, 39, 12, F_MONO, '400', p.muted, 'right');
    rect(g, x, HEAD_RULE, C, 1, p.rule);
    rect(g, x, HEAD_KICK, C * 0.3, 11, p.muted);
    const fs = Math.min(42, C * 0.075);
    let y = HEAD_TITLE;
    if (title) y += wrap(g, title, x, y, C, fs, fs * 1.2, 3, p.ink);
    else {
      bars(g, x, y, C * 0.8, fs * 2.4, fs * 1.2, p.ink, 3);
      y += fs * 2.4;
    }
    y += 22;
    greek(g, x, y, C * 0.9, 56, p.ink2, 28, 9);
    y += 70;
    rect(g, x, y, C, 1, p.rule);
    y += 24;
    greek(g, x, y, C, H - y, p.soft, 26, 17);
    // 오른쪽 여백의 흐린 세로 제목
    for (let i = 0; i < 3; i++) rect(g, x + C + 18 + i * 34, 26, 16, H * (0.5 - i * 0.1), i ? p.faint : p.soft);
    return pen.cv;
  });
}

/* ================================================================ 렌더러 */
/** 화면에 그리는 한 면 (그림 + 실제 모습으로 바뀌는 중이면 그 그림과 겹침 정도) */
export interface Face {
  cv: HTMLCanvasElement;
  alt?: HTMLCanvasElement;
  t0?: number;
}
type Col = { x: number; top: number; bot: number; w: number; u: number; sf: number; sb: number };
interface R {
  segs: number;
  size(W: number, H: number, k: number): void;
  clear(c: string): void;
  half(f: Face, side: 'l' | 'r'): void;
  leaf(cols: Col[], front: Face, back: Face): void;
  /** 화면 전체 높이의 가로 그늘 띠 (x0에서 a0 → x1에서 a1) */
  shadow(x0: number, x1: number, a0: number, a1: number): void;
  zoom(f: Face, c: Cam): void;
  fill(x: number, y: number, w: number, h: number, color: string, a: number): void;
  free(): void;
}
let now = 0;
const mixOf = (f: Face) => (f.alt ? clamp((now - (f.t0 ?? now)) / XFADE) : 0);

const rgbCache = new Map<string, [number, number, number]>();
function rgb(c: string): [number, number, number] {
  let v = rgbCache.get(c);
  if (!v) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const g = cv.getContext('2d')!;
    g.fillStyle = c;
    g.fillRect(0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    v = [d[0] / 255, d[1] / 255, d[2] / 255];
    rgbCache.set(c, v);
  }
  return v;
}

const VS = `attribute vec3 a_pos;attribute vec2 a_uv;attribute float a_shade;varying vec2 v_uv;varying float v_shade;
void main(){v_uv=a_uv;v_shade=a_shade;gl_Position=vec4(a_pos.xy,0.0,a_pos.z);}`;
const FS = `precision mediump float;uniform sampler2D u_tex;uniform sampler2D u_alt;uniform sampler2D u_thru;
uniform float u_mix;uniform float u_thruAmt;uniform float u_night;uniform float u_solid;uniform vec4 u_color;
varying vec2 v_uv;varying float v_shade;
void main(){
  if(u_solid>0.5){gl_FragColor=vec4(u_color.rgb,u_color.a*v_shade);return;}
  vec4 c=mix(texture2D(u_tex,v_uv),texture2D(u_alt,v_uv),u_mix);
  if(u_thruAmt>0.0){vec3 t=texture2D(u_thru,vec2(1.0-v_uv.x,v_uv.y)).rgb;vec3 m=u_night>0.5?max(c.rgb,t):min(c.rgb,t);c.rgb=mix(c.rgb,m,u_thruAmt);}
  gl_FragColor=vec4(c.rgb*(1.0-v_shade),1.0);
}`;

/** WebGL1: 넘어가는 잎 = 32칸 곡면 메시, 앞면/뒷면은 같은 메시를 면 가리기(CULL_FACE)로 나눠 그림 */
function glRenderer(cv: HTMLCanvasElement): R | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = cv.getContext('webgl', { alpha: false, antialias: true, depth: false, stencil: false, preserveDrawingBuffer: false }) as WebGLRenderingContext | null;
  } catch {
    gl = null;
  }
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl!.createShader(type)!;
    gl!.shaderSource(s, src);
    gl!.compileShader(s);
    return gl!.getShaderParameter(s, gl!.COMPILE_STATUS) ? s : null;
  };
  const vs = sh(gl.VERTEX_SHADER, VS);
  const fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const pr = gl.createProgram()!;
  gl.attachShader(pr, vs);
  gl.attachShader(pr, fs);
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const U = (n: string) => gl!.getUniformLocation(pr, n);
  const u = { tex: U('u_tex'), alt: U('u_alt'), thru: U('u_thru'), mix: U('u_mix'), thruAmt: U('u_thruAmt'), night: U('u_night'), solid: U('u_solid'), color: U('u_color') };
  gl.uniform1i(u.tex, 0);
  gl.uniform1i(u.alt, 1);
  gl.uniform1i(u.thru, 2);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  const A = (n: string) => gl!.getAttribLocation(pr, n);
  const aPos = A('a_pos');
  const aUv = A('a_uv');
  const aSh = A('a_shade');
  gl.enableVertexAttribArray(aPos);
  gl.enableVertexAttribArray(aUv);
  gl.enableVertexAttribArray(aSh);
  gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 24, 12);
  gl.vertexAttribPointer(aSh, 1, gl.FLOAT, false, 24, 20);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.frontFace(gl.CCW);
  const data = new Float32Array(6 * 80);
  let W = 1;
  let H = 1;
  const put = (i: number, x: number, y: number, w: number, s: number, t: number, sd: number) => {
    const o = i * 6;
    data[o] = (x / W * 2 - 1) * w;
    data[o + 1] = (1 - y / H * 2) * w;
    data[o + 2] = w;
    data[o + 3] = s;
    data[o + 4] = t;
    data[o + 5] = sd;
  };
  const flush = (n: number) => {
    gl!.bufferData(gl!.ARRAY_BUFFER, data.subarray(0, n * 6), gl!.DYNAMIC_DRAW);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, n);
  };
  const texs = new Map<HTMLCanvasElement, WebGLTexture>();
  const texOf = (c: HTMLCanvasElement) => {
    let t = texs.get(c);
    if (!t) {
      t = gl!.createTexture()!;
      gl!.bindTexture(gl!.TEXTURE_2D, t);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, c);
      texs.set(c, t);
    }
    return t;
  };
  const bind = (f: Face, thru?: Face) => {
    gl!.uniform1f(u.solid, 0);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, texOf(f.cv));
    gl!.activeTexture(gl!.TEXTURE1);
    gl!.bindTexture(gl!.TEXTURE_2D, texOf(f.alt ?? f.cv));
    gl!.uniform1f(u.mix, mixOf(f));
    gl!.activeTexture(gl!.TEXTURE2);
    gl!.bindTexture(gl!.TEXTURE_2D, texOf((thru ?? f).cv));
    gl!.uniform1f(u.thruAmt, thru ? 0.07 : 0);
    gl!.uniform1f(u.night, P().night ? 1 : 0);
  };
  const solid = (c: string, a = 1) => {
    const [r, g, b] = rgb(c);
    gl!.uniform1f(u.solid, 1);
    gl!.uniform4f(u.color, r, g, b, a);
  };
  /** 평평한 사각형 (왼쪽/오른쪽 끝의 그늘값 s0/s1) */
  const quad = (x0: number, y0: number, x1: number, y1: number, u0: number, u1: number, s0 = 0, s1 = 0) => {
    put(0, x0, y0, 1, u0, 0, s0);
    put(1, x0, y1, 1, u0, 1, s0);
    put(2, x1, y0, 1, u1, 0, s1);
    put(3, x1, y1, 1, u1, 1, s1);
    flush(4);
  };
  return {
    segs: 32,
    size(w, h, k) {
      W = w;
      H = h;
      cv.width = Math.max(2, Math.round(w * k));
      cv.height = Math.max(2, Math.round(h * k));
      gl!.viewport(0, 0, cv.width, cv.height);
    },
    clear(c) {
      const [r, g, b] = rgb(c);
      gl!.clearColor(r, g, b, 1);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
    },
    half(f, side) {
      bind(f);
      quad(side === 'l' ? 0 : W / 2, 0, side === 'l' ? W / 2 : W, H, side === 'l' ? 0 : 0.5, side === 'l' ? 0.5 : 1);
    },
    leaf(cols, front, back) {
      gl!.enable(gl!.CULL_FACE);
      // 앞면: 오른쪽 절반(0.5..1) · 뒷면: 왼쪽 절반(0.5..0, 접히는 선에서 멀수록 왼쪽 = 좌우가 뒤집혀 보이는 면을 바로 읽히게)
      for (const pass of [0, 1]) {
        gl!.cullFace(pass ? gl!.FRONT : gl!.BACK);
        if (pass) bind(back, front);
        else bind(front);
        cols.forEach((c, i) => {
          const s = pass ? 0.5 - 0.5 * c.u : 0.5 + 0.5 * c.u;
          const sd = pass ? c.sb : c.sf;
          put(i * 2, c.x, c.top, c.w, s, 0, sd);
          put(i * 2 + 1, c.x, c.bot, c.w, s, 1, sd);
        });
        flush(cols.length * 2);
      }
      gl!.disable(gl!.CULL_FACE);
    },
    shadow(x0, x1, a0, a1) {
      solid('#000');
      quad(x0, 0, x1, H, 0, 0, a0, a1);
    },
    zoom(f, c) {
      bind(f);
      const x0 = W / 2 - c.x * c.z;
      const y0 = H / 2 - c.y * c.z;
      quad(x0, y0, x0 + W * c.z, y0 + H * c.z, 0, 1);
    },
    fill(x, y, w, h, color, a) {
      solid(color, a);
      quad(x, y, x + w, y + h, 0, 0, 1, 1);
    },
    free() {
      texs.forEach((t) => gl!.deleteTexture(t));
      texs.clear();
    },
  };
}

/** 2D 캔버스 폴백: 잎 = 세로 20조각, 조각마다 원근 크기로 늘려 그림 */
function ctxRenderer(cv: HTMLCanvasElement): R {
  const g = cv.getContext('2d', { alpha: false })!;
  let W = 1;
  let H = 1;
  let k = 1;
  const img = (f: Face, s0: number, s1: number, x: number, y: number, w: number, h: number) => {
    const tw = f.cv.width;
    g.drawImage(f.cv, s0 * tw, 0, Math.max(1, (s1 - s0) * tw), f.cv.height, x, y, w, h);
    const m = mixOf(f);
    if (m > 0 && f.alt) {
      g.globalAlpha = m;
      const aw = f.alt.width;
      g.drawImage(f.alt, s0 * aw, 0, Math.max(1, (s1 - s0) * aw), f.alt.height, x, y, w, h);
      g.globalAlpha = 1;
    }
  };
  return {
    segs: 20,
    size(w, h, kk) {
      W = w;
      H = h;
      k = kk;
      cv.width = Math.max(2, Math.round(w * k));
      cv.height = Math.max(2, Math.round(h * k));
    },
    clear(c) {
      g.setTransform(k, 0, 0, k, 0, 0);
      g.globalAlpha = 1;
      g.fillStyle = c;
      g.fillRect(0, 0, W, H);
    },
    half(f, side) {
      img(f, side === 'l' ? 0 : 0.5, side === 'l' ? 0.5 : 1, side === 'l' ? 0 : W / 2, 0, W / 2, H);
    },
    leaf(cols, front, back) {
      for (let i = 0; i < cols.length - 1; i++) {
        const a = cols[i];
        const b = cols[i + 1];
        const top = (a.top + b.top) / 2;
        const h = (a.bot + b.bot) / 2 - top;
        if (b.x >= a.x) {
          img(front, 0.5 + 0.5 * a.u, 0.5 + 0.5 * b.u, a.x, top, b.x - a.x + 0.6, h);
          g.fillStyle = `rgba(0,0,0,${((a.sf + b.sf) / 2).toFixed(3)})`;
          g.fillRect(a.x, top, b.x - a.x + 0.6, h);
        } else {
          img(back, 0.5 - 0.5 * b.u, 0.5 - 0.5 * a.u, b.x - 0.3, top, a.x - b.x + 0.6, h);
          g.fillStyle = `rgba(0,0,0,${((a.sb + b.sb) / 2).toFixed(3)})`;
          g.fillRect(b.x - 0.3, top, a.x - b.x + 0.6, h);
        }
      }
    },
    shadow(x0, x1, a0, a1) {
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, `rgba(0,0,0,${a0})`);
      gr.addColorStop(1, `rgba(0,0,0,${a1})`);
      g.fillStyle = gr;
      g.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H);
    },
    zoom(f, c) {
      g.setTransform(k * c.z, 0, 0, k * c.z, k * (W / 2 - c.x * c.z), k * (H / 2 - c.y * c.z));
      img(f, 0, 1, 0, 0, W, H);
      g.setTransform(k, 0, 0, k, 0, 0);
    },
    fill(x, y, w, h, color, a) {
      g.globalAlpha = a;
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
      g.globalAlpha = 1;
    },
    free() {},
  };
}

/* ================================================================ 엔진 */
let layer: HTMLElement | null = null;
let cv: HTMLCanvasElement | null = null;
let R: R | null = null;
let glDead = false;
let vw = 0;
let vh = 0;

function getLayer() {
  if (!layer || !layer.isConnected) {
    layer = document.querySelector<HTMLElement>('.pt-layer') ?? document.createElement('div');
    layer.className = 'pt-layer';
    layer.setAttribute('aria-hidden', 'true');
    if (!layer.isConnected) document.documentElement.append(layer);
  }
  return layer;
}
function freshCanvas() {
  const c = document.createElement('canvas');
  c.className = 'pt-canvas';
  c.style.display = 'none';
  if (cv?.isConnected) cv.replaceWith(c);
  else getLayer().append(c);
  cv = c;
  return c;
}
function ensure() {
  if (cv && cv.isConnected && R) return;
  R?.free();
  let c = freshCanvas();
  const r = glDead ? null : glRenderer(c);
  if (!r) {
    // 실패한 캔버스는 WebGL에 묶였을 수 있으므로 새 캔버스에 2D로
    if (!glDead) c = freshCanvas();
    glDead = true;
    R = ctxRenderer(c);
  } else {
    R = r;
    c.addEventListener(
      'webglcontextlost',
      (e) => {
        // 컨텍스트를 잃으면 즉시 2D로 — 진행 중인 장면은 다음 프레임부터 2D 캔버스에 그대로 이어서
        e.preventDefault();
        glDead = true;
        const show = cv?.style.display;
        const op = cv?.style.opacity;
        R = ctxRenderer(freshCanvas());
        cv!.style.display = show ?? 'none';
        cv!.style.opacity = op ?? '';
        R.size(vw, vh, scale());
      },
      { once: true }
    );
  }
}
const scale = () => Math.min(devicePixelRatio || 1, 1.25);

/** 화면 크기 — 넘김 층(화면 고정, inset 0)의 폭 = 스크롤바 자리를 뺀 화면 폭 */
export function measure() {
  vw = getLayer().clientWidth || document.documentElement.clientWidth;
  vh = window.innerHeight;
  return { W: vw, H: vh };
}

/* ---------- 장면 재생 ---------- */
type Phase = { t0: number; dur: number; draw: (t: number) => void; op: (t: number) => number; done: (ok: boolean) => void; skippable?: boolean };
let runId = 0;
let active = 0;
let phase: Phase | null = null;
let hold: (() => void) | null = null;
let opacity = 0;
let raf = 0;
let life = 0;

function tick(ts: number) {
  raf = 0;
  if (!active || !R || !cv) return;
  now = ts;
  const p = phase;
  if (p) {
    const t = clamp(ts - p.t0, 0, p.dur);
    p.draw(t);
    setOpacity(p.op(t));
    if (ts - p.t0 >= p.dur) {
      phase = null;
      hold = () => p.draw(p.dur);
      p.done(true);
    }
  } else hold?.();
  if (active) raf = requestAnimationFrame(tick);
}
function setOpacity(o: number) {
  if (Math.abs(o - opacity) < 0.002 && cv!.style.opacity !== '') return;
  opacity = o;
  cv!.style.opacity = o >= 0.999 ? '1' : o.toFixed(3);
}
function play(id: number, dur: number, draw: (t: number) => void, op: (t: number) => number, skippable = false): Promise<boolean> {
  if (id !== active) return Promise.resolve(false);
  return new Promise((done) => {
    phase?.done(false);
    phase = { t0: performance.now(), dur, draw, op, done, skippable };
    draw(0);
    setOpacity(op(0));
    if (!raf) raf = requestAnimationFrame(tick);
  });
}

/** 새 연출 시작 — 이전 연출은 그 자리에서 끝남. 돌려받은 번호로 이후 단계를 부름 */
export function begin(): number {
  cancel();
  ensure();
  pal = palette();
  measure();
  R!.size(vw, vh, scale());
  const id = ++runId;
  active = id;
  opacity = 0;
  cv!.style.opacity = '0';
  cv!.style.display = 'block';
  clearTimeout(life);
  life = window.setTimeout(() => active === id && cancel(), MAX_LIFE);
  return id;
}
export const alive = (id: number) => id === active && id !== 0;
/** 지금 연출을 걷음 (번호가 다르면 이미 다른 연출이 시작된 것이므로 그대로) */
export function end(id: number) {
  if (id === active) cancel();
}
/** 무엇이 진행 중이든 즉시 걷음 */
export function cancel() {
  const p = phase;
  phase = null;
  hold = null;
  active = 0;
  clearTimeout(life);
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  if (cv) {
    cv.style.display = 'none';
    cv.style.opacity = '0';
  }
  R?.free();
  p?.done(false);
}
export const busy = () => active !== 0;
export const isZooming = () => !!phase?.skippable;
/** 확대해 들어가는 중이면 바로 끝냄 (부른 쪽은 약속이 풀리는 대로 캔버스를 걷음) */
export function skipZoom() {
  const p = phase;
  if (!p?.skippable) return false;
  phase = null;
  hold = () => p.draw(p.dur);
  p.done(true);
  return true;
}
/** 마지막 장면 그대로 투명도만 바꿈 */
export function fade(id: number, to: number, ms: number) {
  const from = opacity;
  const draw = hold ?? (() => {});
  return play(id, ms, () => draw(), (t) => lerp(from, to, clamp(t / ms)));
}
/** 도착 면을 실제 모습으로 (짧게 겹쳐 바꿈) */
export function replaceFace(f: Face, cvNew: HTMLCanvasElement) {
  f.alt = cvNew;
  f.t0 = performance.now();
}
export const face = (c: HTMLCanvasElement): Face => ({ cv: c });

/* ---------- 넘김 ---------- */
function columns(base: number, lift: number, dir: number, n: number): Col[] {
  const w = vw / 2;
  const persp = w * 3.2;
  const seg = w / n;
  const out: Col[] = [];
  let X = 0;
  let Z = 0;
  const angle = (i: number) => {
    const a = base + dir * lift * Math.pow((i + 1) / n, 1.7);
    return dir < 0 ? Math.max(-180, a) : Math.min(0, a);
  };
  const angs = Array.from({ length: n }, (_, i) => angle(i));
  for (let i = 0; i <= n; i++) {
    const a = i === 0 ? angs[0] : i === n ? angs[n - 1] : (angs[i - 1] + angs[i]) / 2;
    const sc = persp / (persp - Z);
    const abs = Math.abs(a);
    out.push({
      x: w + X * sc,
      top: vh / 2 - (vh / 2) * sc,
      bot: vh / 2 + (vh / 2) * sc,
      w: 1 / sc,
      u: i / n,
      sf: abs <= 90 ? 0.34 * Math.sin(rad(abs)) : 0,
      sb: abs > 90 ? 0.3 * Math.sin(rad(abs)) : 0,
    });
    if (i < n) {
      X += seg * Math.cos(rad(angs[i]));
      Z -= seg * Math.sin(rad(angs[i]));
    }
  }
  return out;
}

export interface TurnOpts {
  forward: boolean;
  /** 0 = 지금 면, 마지막 = 도착할 면, 그 사이 = 지나가는 면 */
  faces: Face[];
  leaf: number;
  /** 처음 이만큼 캔버스가 0 → 1로 겹쳐 나타남 */
  fadeIn?: number;
}
/** 화면 가운데를 접는 선으로 삼아 넘김. 다 내려앉으면 true (중간에 다른 연출이 시작되면 false) */
export function turn(id: number, o: TurnOpts) {
  const { forward, faces, leaf } = o;
  const n = Math.max(1, faces.length - 1);
  const keep = faces[0];
  const dest = faces[n];
  const leaves = Array.from({ length: n }, (_, i) => (forward ? { front: faces[i], back: faces[i + 1] } : { front: faces[i + 1], back: faces[i] }));
  const a0 = forward ? 0 : -180;
  const a1 = forward ? -180 : 0;
  const dir = forward ? -1 : 1;
  const total = leaf + STAG * (n - 1);
  const draw = (t: number) => {
    const r = R!;
    const W = vw;
    r.clear(P().paper);
    r.half(forward ? keep : dest, 'l');
    r.half(forward ? dest : keep, 'r');
    // 접히는 가운데 선 그림자
    r.shadow(W / 2 - 60, W / 2, 0, 0.16);
    r.shadow(W / 2, W / 2 + 60, 0.16, 0);
    const state = leaves.map((l, i) => {
      const e = easeTurn(clamp((t - i * STAG) / leaf));
      const base = a0 + (a1 - a0) * e;
      // 오른쪽(아직 안 넘긴)에서는 앞 장이 위, 왼쪽 더미에서는 나중에 넘긴 장이 위
      const z = (forward ? base > -90 : base < -90) ? -i : i;
      return { l, base, lift: Math.sin(Math.PI * e) * BEND, z };
    });
    state.sort((p, q) => p.z - q.z);
    for (const s of state) {
      const cols = columns(s.base, s.lift, dir, r.segs);
      const k = Math.sin(rad(Math.abs(s.base)));
      if (k > 0.01) {
        // 들린 잎이 바닥(아래 면)에 드리우는 그림자 — 잎 끝 너머로 부드럽게 번짐
        const edge = cols[cols.length - 1].x;
        const soft = 30 + 90 * k;
        if (s.base > -90) r.shadow(W / 2, Math.max(W / 2 + 1, edge + soft), 0.26 * k, 0);
        else r.shadow(Math.min(W / 2 - 1, edge - soft), W / 2, 0, 0.26 * k);
      }
      r.leaf(cols, s.l.front, s.l.back);
    }
  };
  const fi = o.fadeIn ?? 0;
  return play(id, total, draw, (t) => (fi ? clamp(t / fi) : 1));
}

export interface ZoomOpts {
  face: Face;
  from: Cam;
  to: Cam;
  dur: number;
  ease: (t: number) => number;
  /** 움직이기 전 머무는 시간 (고른 상자 표시) */
  hold?: number;
  /** 고른 기사 상자 둘레의 잉크 테두리 */
  mark?: Box;
  fadeIn?: number;
  /** 끝의 이만큼 동안 캔버스가 1 → 0 (밑의 실제 기사가 드러남) */
  fadeOut?: number;
  skippable?: boolean;
}
/** 지면 그림 한 장을 카메라로 확대·축소 */
export function zoom(id: number, o: ZoomOpts) {
  const hold = o.hold ?? 0;
  const total = hold + o.dur;
  const draw = (t: number) => {
    const r = R!;
    const p = P();
    const e = o.ease(clamp((t - hold) / o.dur));
    const c = zoomCam(o.from, o.to, e);
    r.clear(p.paper);
    r.zoom(o.face, c);
    if (o.mark) {
      const a = t < hold ? clamp(t / Math.max(1, hold)) : clamp(1 - e * 3);
      if (a > 0.01) {
        const b = o.mark;
        const x = vw / 2 - c.x * c.z + (b.x - 5) * c.z;
        const y = vh / 2 - c.y * c.z + (b.y - 5) * c.z;
        const w = (b.w + 10) * c.z;
        const h = (b.h + 10) * c.z;
        r.fill(x, y, w, h, p.ink, a * 0.06);
        r.fill(x - 1.5, y - 1.5, w + 3, 3, p.ink, a);
        r.fill(x - 1.5, y + h - 1.5, w + 3, 3, p.ink, a);
        r.fill(x - 1.5, y - 1.5, 3, h + 3, p.ink, a);
        r.fill(x + w - 1.5, y - 1.5, 3, h + 3, p.ink, a);
      }
    }
  };
  const op = (t: number) => {
    let v = 1;
    if (o.fadeIn) v = Math.min(v, clamp(t / o.fadeIn));
    if (o.fadeOut) v = Math.min(v, clamp((total - t) / o.fadeOut));
    return v;
  };
  return play(id, total, draw, op, o.skippable);
}

// 무슨 일이 있어도(이동 실패·중단) 캔버스가 화면에 붙어 있지 않게 — 문서가 뜬 뒤 연출이 멈춰 있으면 걷음
document.addEventListener('astro:page-load', () => {
  const id = active;
  if (!id) return;
  window.setTimeout(() => {
    if (active === id && !phase) cancel();
  }, 2500);
});
// 주간/야간이 바뀌면 그림 색도 바뀜 (문서 교체 때 같은 값으로 다시 적히는 것은 무시)
let theme = document.documentElement.dataset.theme;
new MutationObserver(() => {
  const t = document.documentElement.dataset.theme;
  if (!t || t === theme) return;
  theme = t;
  pal = null;
  tiles = null;
  cache.clear();
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
