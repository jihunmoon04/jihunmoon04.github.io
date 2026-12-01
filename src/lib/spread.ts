/**
 * 펼친 지면(속지) — 읽기 띠 · 이웃 기사 이동 · 지면(개관) · 확대/축소.
 *
 * 두 가지 배치를 오갑니다.
 *  - 읽기 띠(1배): 같은 지면의 기사들이 옆으로 붙어 있고, 지금 기사가 화면 가운데 단을 채움.
 *    왼쪽 여백엔 목차(오늘의 지면), 오른쪽 여백엔 같은 지면의 기사 제목이 세로로 — 지금 기사는 뚜렷하게,
 *    멀수록 흐리게. 스크롤은 문서 스크롤 그대로.
 *  - 지면(개관): 크기가 다른 기사 상자로 짠 신문 지면. 상자 = 기사 머리(읽기 화면과 같은 마크업을 축소)
 *    + 첫 도판 + 본문 앞부분(여러 단). 표지에서 들어올 때와 표지로 돌아갈 때만 보임.
 * 확대가 끝나는 순간 상자의 머리가 읽기 화면의 머리와 같은 크기·자리에 오도록 카메라를 맞추고,
 * 그 사이 읽기 띠를 상자에 붙여 서서히 드러냄(본문만 여러 단 → 한 단으로 바뀜).
 *
 * 종이 넘김(src/lib/pageturn.ts)과의 약속
 *  - 표지 → 속지: 문서가 바뀌면 ensureSpread() → spreadArrive() 로 지면을 표지 자리에 깔고,
 *    종이가 다 넘어가면 spreadZoomIn().
 *  - 속지 → 표지: spreadZoomOut() 이 끝날 때까지 문서 교체를 미루고, 끝나면 spreadSnapshot() 을 넘기는 종이 밑에 깜.
 */
import { navigate } from 'astro:transitions/client';
import { flipTheme, syncThemeButtons } from '@/lib/theme';
import { ro } from '@/lib/site';

type Cam = { x: number; y: number; z: number };
type Rect = { left: number; top: number; width: number; height: number };
type Box = { x: number; y: number; w: number; h: number; face: 0 | 1 };

const PAN = 520;
const HOLD = 140;
const ZOOM_IN = 950;
export const ZOOM_OUT = 720;
const GUTTER = 64;
const MAX_COL = 820;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** 확대: 넘김이 내려앉은 직후라 너무 느리게 출발하지 않고, 끝은 부드럽게 */
const easeZoom = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
/** 축소: 끝에서 완전히 멈추기 직전 넘김이 이어받도록 끝을 덜 늦춤 */
const easeZoomOut = (t: number) => 1 - Math.pow(1 - t, 2.2);
const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const instantTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });

interface State {
  root: HTMLElement;
  strip: HTMLElement;
  row: HTMLElement;
  ov: HTMLElement;
  arts: HTMLElement[];
  /** 세로 제목: 오른쪽 여백(넓은 화면에선 이것 하나) · 왼쪽 여백(폰에서 이전 기사) */
  peek: HTMLElement;
  peekL: HTMLElement;
  index: HTMLElement | null;
  cur: number;
  mode: 'reading' | 'pan' | 'ov' | 'zoom';
  // 읽기 띠
  W: number;
  H: number;
  C: number;
  pw: number;
  colX: number[];
  rowW: number;
  px: number;
  py: number;
  // 지면
  rect: Rect;
  sheet: HTMLElement | null;
  blocks: Box[];
  cam: Cam;
  ro: ResizeObserver;
}

let S: State | null = null;

/* ================================================================ 재생기 */
/**
 * 옆 이동도 확대·축소처럼 미리 계산한 장면을 합성 단계(Web Animations)에 맡김 —
 * 이동을 시작하는 순간 세로 제목·발표자료를 갈아 끼우느라 스크립트가 바빠도 끊기지 않음
 */
type PanPlay = { a: Animation; x0: number; y0: number; x1: number };
let panPlay: PanPlay | null = null;
const PAN_SAMPLES = 40;
const panAt = (p: PanPlay, t: number) => {
  const e = ease(t);
  return { x: lerp(p.x0, p.x1, e), y: lerp(p.y0, 0, e) };
};
/** 옆으로 옮겨 가는 중인 지금 자리 */
const panNow = (p: PanPlay) => panAt(p, clamp(p.a.effect?.getComputedTiming().progress ?? 0));
function stopPan() {
  const p = panPlay;
  panPlay = null;
  p?.a.cancel();
}
function stop() {
  stopPan();
  if (zoomPlay) {
    const z = zoomPlay;
    zoomPlay = null;
    z.anims.forEach((a) => a.cancel());
  }
}

/**
 * 확대·축소는 미리 계산한 장면을 브라우저 합성 단계(Web Animations)에 맡겨 돌림 —
 * 문서가 막 바뀌어 스크립트가 바쁜 순간에도 끊기지 않음. 끝나면 마지막 상태를 직접 적고 애니메이션을 걷음.
 */
type Track = { el: HTMLElement; frame: (p: number) => Keyframe };
type ZoomPlay = { anims: Animation[]; done: () => void };
let zoomPlay: ZoomPlay | null = null;
const ZOOM_SAMPLES = 48;
function playZoom(T: number, tracks: Track[], done: () => void) {
  stop();
  const anims = tracks.map(({ el, frame }) => {
    const frames: Keyframe[] = [];
    for (let k = 0; k <= ZOOM_SAMPLES; k++) frames.push({ ...frame(k / ZOOM_SAMPLES), offset: k / ZOOM_SAMPLES });
    return el.animate(frames, { duration: T, easing: 'linear', fill: 'both' });
  });
  const z: ZoomPlay = { anims, done };
  zoomPlay = z;
  anims[0].finished.then(
    () => zoomPlay === z && finishZoom(),
    () => {}
  );
}
function finishZoom() {
  const z = zoomPlay;
  if (!z) return;
  zoomPlay = null;
  z.done(); // 마지막 상태를 인라인 스타일로 적은 뒤
  z.anims.forEach((a) => a.cancel()); // 애니메이션을 걷음 (같은 프레임 안이라 튀지 않음)
}
/** 확대·축소 중이면 끝 장면으로 건너뜀 */
function skip() {
  if (!zoomPlay) return false;
  finishZoom();
  return true;
}

/* ================================================================ 준비 */
function setup(root: HTMLElement): State {
  const st: State = {
    root,
    strip: root.querySelector('.sp-strip')!,
    row: root.querySelector('.sp-row')!,
    ov: root.querySelector('.sp-ov')!,
    arts: [...root.querySelectorAll<HTMLElement>('.sp-art')],
    peek: root.querySelector('.sp-peek.r')!,
    peekL: root.querySelector('.sp-peek.l')!,
    index: root.querySelector('.sp-index'),
    cur: Number(root.dataset.current) || 0,
    mode: 'reading',
    W: 0,
    H: 0,
    C: 0,
    pw: 0,
    colX: [],
    rowW: 0,
    px: 0,
    py: 0,
    rect: { left: 0, top: 0, width: 0, height: 0 },
    sheet: null,
    blocks: [],
    cam: { x: 0, y: 0, z: 1 },
    ro: new ResizeObserver(() => {
      // 문서가 바뀌어 이 지면이 사라졌으면 감시를 멈춤 (사라진 기사를 다시 읽는 중으로 만들며 주소를 되돌리지 않게)
      if (!st.root.isConnected) return st.ro.disconnect();
      if (S !== st || st.mode !== 'reading') return;
      if (st.root.clientWidth !== st.W) {
        const y = window.scrollY;
        layout();
        enterReading(st.cur, y);
      } else fit();
    }),
  };
  const i = st.arts.findIndex((a) => a.dataset.href === location.pathname.replace(/\/+$/, ''));
  if (i >= 0) st.cur = i;
  S = st;
  markFar(st.cur);
  root.classList.add('is-live');
  backToEntry(root);
  syncThemeButtons();
  layout();
  st.arts.forEach((a) => st.ro.observe(a));
  // 세로 스크롤바가 생기거나 없어져 화면 폭이 바뀌면 다시 짬 (resize 이벤트로는 알 수 없음)
  st.ro.observe(document.documentElement);
  return st;
}

/** 이 지면에 들어올 때 거친 표지 (넘김 엔진이 기록). 없으면 이 지면이 속한 면의 표지 */
const ENTRY_KEY = 'ml-entry';
export function rememberEntry(cover: string, to: string) {
  try {
    sessionStorage.setItem(ENTRY_KEY, JSON.stringify({ cover, to }));
  } catch {
    /* 저장소를 쓸 수 없으면 속한 면의 표지로 */
  }
}
function backToEntry(root: HTMLElement) {
  let entry: { cover: string; to: string } | null = null;
  try {
    entry = JSON.parse(sessionStorage.getItem(ENTRY_KEY) || 'null');
  } catch {
    entry = null;
  }
  const covers: { h: string; no: number; label: string }[] = JSON.parse(root.dataset.covers || '[]');
  const hrefs = [...root.querySelectorAll<HTMLElement>('.sp-art')].map((a) => a.dataset.href);
  const c = entry && hrefs.includes(entry.to) ? covers.find((x) => x.h === entry!.cover) : null;
  const target = c ?? covers.find((x) => x.h === root.dataset.cover);
  if (!target) return;
  root.dataset.cover = target.h;
  root.querySelectorAll<HTMLAnchorElement>('a[data-back]').forEach((a) => {
    a.href = target.h;
    const lab = a.querySelector('span');
    if (lab) lab.textContent = `${target.no}면 ${target.label}${ro(target.label)}`;
  });
}

function layout() {
  const s = S!;
  // 화면 고정 요소가 쓰는 폭 = 지면 폭 (스크롤바 자리는 뺌. documentElement.clientWidth는 비워 둔 스크롤바 자리를 못 뺌)
  s.W = s.root.clientWidth || document.documentElement.clientWidth;
  s.H = window.innerHeight;
  const pmin = s.W < 640 ? 42 : 72;
  s.C = Math.min(s.W - 2 * pmin, MAX_COL);
  s.pw = (s.W - s.C) / 2;
  s.colX = s.arts.map((_, i) => i * (s.C + GUTTER));
  s.rowW = s.arts.length * (s.C + GUTTER) - GUTTER;
  s.root.style.setProperty('--C', `${s.C}px`);
  s.root.style.setProperty('--pw', `${s.pw}px`);
  placeIndex();
  s.row.style.width = `${s.rowW}px`;
  s.arts.forEach((a, i) => (a.style.left = `${s.colX[i]}px`));
  s.rect = anchorRect();
  buildOverview();
}

/** 오늘의 지면 카드(왼쪽 여백): 여백이 넉넉하고 화면이 충분히 높을 때만 */
const IX_MIN_W = 210;
const IX_MIN_H = 620;
function placeIndex() {
  const s = S!;
  s.root.classList.toggle('has-index', !!s.index && s.pw >= IX_MIN_W && s.H >= IX_MIN_H);
}

/** 지면 = 화면 전체. 가운데 선을 기준으로 왼쪽 면 | 오른쪽 면 (rect = 오른쪽 면 자리) */
function anchorRect(): Rect {
  const s = S!;
  return { left: s.W / 2, top: 0, width: s.W / 2, height: s.H };
}

/* ================================================================ 지면(개관) 짜기 */
/**
 * 기사 상자 틀 — 한 면을 4단으로 나눈 신문 격자 [면, 시작 단, 단 수, y, h] (y·h는 면 내용 칸 높이 비율).
 * 첫 칸이 머리기사(2단). 상자는 읽기 단보다 좁아야 확대해 들어가는 느낌이 남(1단 ≈ 3배, 2단 ≈ 1.5배).
 * 기사보다 칸이 많으면 남는 칸은 장식, 기사가 더 많으면 큰 칸부터 반씩 나눔.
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

function slotsFor(n: number, faceW: number, faceH: number) {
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

function staticCopy<T extends Element>(el: T): T {
  const c = el.cloneNode(true) as T;
  c.querySelectorAll('iframe, video, audio, script, noscript').forEach((n) => n.remove());
  c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  c.querySelectorAll('a, button').forEach((n) => n.setAttribute('tabindex', '-1'));
  [...c.querySelectorAll('astro-island, astro-slot, astro-static-slot')].reverse().forEach((n) => {
    const d = document.createElement('div');
    d.style.display = 'contents';
    while (n.firstChild) d.append(n.firstChild);
    n.replaceWith(d);
  });
  return c;
}

/** 문단의 보이는 글자만 — 수식은 그려진 모양(.katex-html)의 글자만 남김 */
function plainText(p: HTMLElement) {
  if (!p.querySelector('.katex')) return p.textContent?.trim() ?? '';
  const c = p.cloneNode(true) as HTMLElement;
  c.querySelectorAll('.katex').forEach((k) => k.replaceWith(k.querySelector('.katex-html')?.textContent ?? ''));
  return c.textContent?.trim() ?? '';
}

/** 상자에 실을 첫 도판: 이미지 · 발표자료 · PDF 첫 쪽 */
function leadVisual(art: HTMLElement): HTMLElement | null {
  const body = art.querySelector('.a-body');
  if (!body) return null;
  const img = body.querySelector<HTMLImageElement>('.prose img');
  if (img?.src) {
    const i = document.createElement('img');
    i.src = img.currentSrc || img.src;
    i.alt = '';
    return i;
  }
  const deck = body.querySelector<HTMLElement>('.slide-deck, .slide-plate-frame, .viz-frame');
  if (deck) return staticCopy(deck);
  const pdf = body.querySelector<HTMLCanvasElement>('canvas.pdf-page[data-rendered]');
  if (pdf?.width) {
    const i = document.createElement('img');
    try {
      i.src = pdf.toDataURL('image/jpeg', 0.7);
      i.className = 'ob-pdf';
      return i;
    } catch {
      return null;
    }
  }
  return null;
}

function buildOverview() {
  const s = S!;
  const { width: fw, height: fh } = s.rect;
  const n = s.arts.length;
  const { boxes, head, foot, padX } = slotsFor(n, fw, fh);
  s.blocks = boxes;

  const sheet = document.createElement('div');
  sheet.className = 'ov-sheet';
  Object.assign(sheet.style, { width: `${fw * 2}px`, height: `${fh}px` });
  sheet.style.setProperty('--C', `${s.C}px`);
  const no = s.root.dataset.no ?? '';
  const title = s.root.dataset.title ?? '';
  const series = s.root.dataset.series ? `${s.root.dataset.series} · ` : '';
  sheet.innerHTML = `
    <div class="ov-head" style="left:${padX}px;width:${fw - padX * 2}px;height:${head}px;--hh:${head}px"><b class="ov-mast">THE MOON LEDGER</b><small>${no}면</small></div>
    <div class="ov-head r" style="left:${fw + padX}px;width:${fw - padX * 2}px;height:${head}px;--hh:${head}px"><b class="ov-banner"></b><small>${series}기사 ${n}편</small></div>
    <div class="ov-foot" style="left:${padX}px;width:${fw - padX * 2}px;height:${foot}px;--fh:${foot}px"><span>THE MOON LEDGER</span><span>— ${no} —</span></div>
    <div class="ov-foot" style="left:${fw + padX}px;width:${fw - padX * 2}px;height:${foot}px;--fh:${foot}px"><span></span><span>— ${no} —</span></div>
    <div class="ov-fold" style="left:${fw}px"></div><div class="ov-mark"></div>`;
  sheet.querySelector('.ov-banner')!.textContent = title;
  sheet.querySelectorAll('.ov-foot span')[2].textContent = title;

  const deco = s.root.querySelector<HTMLTemplateElement>('template.sp-deco')?.content;
  const decoBoxes = deco ? [...deco.children] : [];

  boxes.forEach((b, k) => {
    const el = document.createElement('div');
    Object.assign(el.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    if (k < n) {
      const art = s.arts[k];
      el.className = 'ob';
      const head = document.createElement('div');
      head.className = 'ob-h';
      head.style.transform = `scale(${b.w / s.C})`;
      head.append(staticCopy(art.querySelector('.sp-head')!));
      const body = document.createElement('div');
      body.className = 'ob-b';
      const inner = document.createElement('div');
      inner.className = 'ob-bi';
      const vis = leadVisual(art);
      const wide = b.w > fw * 0.4;
      inner.classList.toggle('row', wide);
      if (vis) {
        const f = document.createElement('div');
        f.className = 'ob-fig';
        f.append(vis);
        inner.append(f);
      }
      const tx = document.createElement('div');
      tx.className = 'ob-tx';
      const deck = art.querySelector('.a-deck')?.textContent?.trim();
      const paras = [...art.querySelectorAll<HTMLElement>('.prose p, .prose li')]
        .filter((p) => !p.closest('.slide-deck, .widget-panel, astro-island'))
        .map(plainText)
        .filter(Boolean)
        .slice(0, 40);
      if (deck) tx.insertAdjacentHTML('beforeend', `<p class="ob-deck"></p>`);
      paras.forEach(() => tx.insertAdjacentHTML('beforeend', '<p></p>'));
      const ps = tx.querySelectorAll('p');
      let pi = 0;
      if (deck) ps[pi++].textContent = deck;
      paras.forEach((t) => (ps[pi++].textContent = t));
      inner.append(tx);
      body.append(inner);
      el.append(head, body);
      el.insertAdjacentHTML('beforeend', '<span class="ob-more">▶ 계속</span>');
    } else {
      // 장식: 2배 크기로 짜서 절반으로. 칸마다 서로 다른 장식을 나눠 싣고(같은 것을 되풀이하지 않음),
      // 장식이 모자라면 남은 칸은 조용한 글자 무늬로
      el.className = 'od';
      const inner = document.createElement('div');
      inner.className = 'od-i';
      Object.assign(inner.style, { width: `${b.w / 0.5}px`, height: `${(b.h - 10) / 0.5}px`, columnCount: String(Math.max(1, Math.round(b.w / 0.5 / 620))) });
      const d = k - n;
      const slots = boxes.length - n;
      for (let j = d; j < decoBoxes.length; j += slots) inner.append(decoBoxes[j].cloneNode(true));
      if (!inner.childElementCount) inner.insertAdjacentHTML('beforeend', '<div class="deco-fill"><i></i><i></i><i></i></div>');
      el.append(inner);
    }
    sheet.append(el);
  });

  s.ov.replaceChildren(sheet);
  s.sheet = sheet;

  // 상자 머리 높이를 재서 본문 칸을 그 아래에 둠 (보이지 않게 잠깐 펼쳐 잼)
  s.root.classList.add('is-measure');
  sheet.querySelectorAll<HTMLElement>('.ob').forEach((el, k) => {
    const b = boxes[k];
    const hh = (el.querySelector<HTMLElement>('.ob-h')!.offsetHeight * b.w) / s.C;
    const body = el.querySelector<HTMLElement>('.ob-b')!;
    const top = hh + 6;
    const h = Math.max(0, b.h - top - 16);
    Object.assign(body.style, { top: `${top}px`, height: `${h}px` });
    const inner = body.querySelector<HTMLElement>('.ob-bi')!;
    Object.assign(inner.style, { width: `${b.w / 0.5}px`, height: `${h / 0.5}px` });
    const tx = inner.querySelector<HTMLElement>('.ob-tx')!;
    const textW = inner.classList.contains('row') && inner.querySelector('.ob-fig') ? (b.w / 0.5) * 0.5 : b.w / 0.5;
    tx.style.columnCount = String(Math.max(1, Math.round(textW / 300)));
  });
  s.root.classList.remove('is-measure');
}

/* ================================================================ 카메라 */
/** 표지 자리: 오른쪽 면 = 표지 지면과 같은 자리, 왼쪽 면은 그 왼쪽(넘긴 종이가 내려앉는 곳) */
const camArrive = (): Cam => {
  const s = S!;
  return { x: s.W / 2 - (s.rect.left - s.rect.width), y: s.H / 2 - s.rect.top, z: 1 };
};
/** 기사 상자 k의 머리가 읽기 화면의 머리와 같은 크기·자리에 오는 카메라 */
const camBlock = (k: number): Cam => {
  const s = S!;
  const b = s.blocks[k];
  const z = s.C / b.w;
  return { x: b.x + (s.W / 2 - s.pw) / z, y: b.y + s.H / 2 / z, z };
};
const camTransform = (c: Cam) => `translate(${S!.W / 2 - c.x * c.z}px, ${S!.H / 2 - c.y * c.z}px) scale(${c.z})`;
function applyCam(c: Cam) {
  const s = S!;
  s.cam = c;
  if (s.sheet) s.sheet.style.transform = camTransform(c);
}
function zoomCam(a: Cam, b: Cam, e: number): Cam {
  if (Math.abs(a.z - b.z) < 1e-6) return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: a.z };
  const z = a.z * Math.pow(b.z / a.z, e);
  const w = (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z);
  return { x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), z };
}
/** 읽기 띠를 상자 k에 붙여 카메라와 함께 움직임 (띠의 s 높이 = 상자 맨 위) */
function glueTransform(k: number, sTop: number, c: Cam) {
  const s = S!;
  const b = s.blocks[k];
  const ax = s.W / 2 - c.x * c.z + c.z * b.x;
  const ay = s.H / 2 - c.y * c.z + c.z * b.y;
  return `translate(${ax}px, ${ay}px) scale(${(c.z * b.w) / s.C}) translate(${-s.colX[k]}px, ${-sTop}px)`;
}
function glue(k: number, sTop: number, op: number) {
  const s = S!;
  s.row.style.transform = glueTransform(k, sTop, s.cam);
  s.row.style.clipPath = `inset(${sTop}px ${s.rowW - s.colX[k] - s.C}px 0px ${s.colX[k]}px)`;
  s.strip.style.opacity = String(op);
}

/* ================================================================ 가장자리 · 도판 */
function setPeeks(op: number) {
  const s = S!;
  [s.peek, s.peekL, s.index].forEach((p) => {
    if (!p) return;
    p.style.opacity = String(op);
    p.classList.toggle('on', op > 0.99);
  });
}
/**
 * 같은 지면의 기사 제목(세로) — 지금 기사는 뚜렷하게, 멀어질수록 흐리게.
 * - 넓은 화면: 오른쪽 여백 하나에 기사 순서대로 고르게 펼침(첫 제목 = 왼쪽 끝, 마지막 = 오른쪽 끝).
 *   제목 자리는 기사를 옮겨 가도 그대로이고 강조만 옮겨 감. 기사가 들어갈 칸보다 많으면 지금 기사를 가운데 둔
 *   만큼만 싣되(양 끝에 닿으면 끝에 붙임), 그래도 첫 기사는 왼쪽 끝 · 마지막 기사는 오른쪽 끝
 * - 폰: 예전처럼 왼쪽 여백엔 이전 기사, 오른쪽 여백엔 이후 기사 (기사 쪽에 가까운 것부터)
 */
const FADE = [0.62, 0.4, 0.26, 0.16, 0.1, 0.06, 0.045, 0.035];
const MAX_SLOTS = 9;
function peekState(i: number, animate = false) {
  const s = S!;
  const n = s.arts.length;
  const split = s.W < 640;
  s.root.classList.toggle('is-split', split);
  const slot = split ? 26 : 44;
  const pad = split ? 12 : Math.min(28, Math.max(12, s.W * 0.02));
  // 넓은 화면의 제목 띠는 목차 상자 폭(--ix-w)만큼만 펼침 (global.css .sp-peek.r)
  const ixW = parseFloat(getComputedStyle(s.root).getPropertyValue('--ix-w')) || 230;
  const room = Math.max(1, Math.floor(((split ? s.pw : Math.min(s.pw, ixW + 8 + pad)) - 8 - pad) / slot));
  const title = (j: number) => {
    const a = s.arts[j];
    const d = Math.abs(j - i);
    const span = document.createElement('span');
    span.textContent = a.dataset.title ?? '';
    if (d === 0) {
      const el = document.createElement('span');
      el.className = 'ttl is-cur';
      el.setAttribute('aria-current', 'true');
      el.append(span);
      return el;
    }
    const link = document.createElement('a');
    link.className = 'ttl';
    link.href = a.dataset.href!;
    link.dataset.go = String(j);
    link.setAttribute('aria-label', `${j < i ? '이전 기사' : '다음 기사'}: ${a.dataset.title}`);
    link.style.setProperty('--o', String(FADE[Math.min(d, FADE.length) - 1]));
    link.style.setProperty('--b', `${(1 + d * 0.55).toFixed(2)}px`);
    link.append(span);
    return link;
  };
  const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k);
  let left: number[] = [];
  let right: number[];
  if (split) {
    const fits = Math.min(FADE.length, room);
    left = range(Math.max(0, i - fits), i - 1).reverse();
    right = range(i + 1, Math.min(n - 1, i + fits));
  } else {
    const cols = Math.min(n, room, MAX_SLOTS);
    const start = clamp(i - Math.floor((cols - 1) / 2), 0, n - cols);
    right = range(start, start + cols - 1);
  }
  const fill = (p: HTMLElement, js: number[]) => {
    p.replaceChildren(...js.map(title));
    p.classList.toggle('none', js.length === 0);
    if (animate && js.length) p.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 300, easing: 'ease' });
  };
  fill(s.peekL, left);
  fill(s.peek, right);
}
/** 원본 발표자료는 지금 읽는 기사에서만 실행 */
function mountMedia(i: number | null) {
  const s = S!;
  s.arts.forEach((a, k) => {
    a.querySelectorAll<HTMLIFrameElement>('iframe[data-src]').forEach((f) => {
      const frame = f.closest('.slide-plate-frame, .viz-frame');
      if (k === i) {
        if (f.getAttribute('src') !== f.dataset.src) {
          if (frame?.classList.contains('viz-frame')) wireViz(f, frame as HTMLElement);
          f.src = f.dataset.src!;
        }
        frame?.classList.add('is-live');
      } else if (f.hasAttribute('src')) {
        const blank = f.cloneNode(false) as HTMLIFrameElement;
        blank.removeAttribute('src');
        f.replaceWith(blank);
        frame?.classList.remove('is-live');
      }
    });
  });
}

/**
 * 본문 그림(원본 HTML): 같은 사이트의 파일이라 안을 들여다볼 수 있음
 * - 높이를 내용에 맞춤 (크기를 정해 둔 그림은 그대로)
 * - 주간/야간을 <html data-theme>으로 알려 줌. <meta name="color-scheme" content="light dark">가 있는 그림은
 *   스스로 야간 색을 맞춘다고 보고 어둡게 덮지 않음
 */
function wireViz(f: HTMLIFrameElement, frame: HTMLElement) {
  f.addEventListener(
    'load',
    () => {
      let doc: Document | null = null;
      try {
        doc = f.contentDocument;
      } catch {
        doc = null;
      }
      if (!doc?.documentElement) return;
      syncVizTheme(doc);
      frame.classList.toggle('is-themed', !!doc.querySelector('meta[name="color-scheme"][content*="dark"]'));
      if (frame.hasAttribute('data-fixed')) return;
      const root = doc.documentElement;
      const fitH = () => {
        const hgt = Math.ceil(root.getBoundingClientRect().height);
        if (hgt > 40) frame.style.height = `${Math.min(hgt, 2400)}px`;
      };
      fitH();
      const W = f.contentWindow as (Window & typeof globalThis) | null;
      if (W?.ResizeObserver) new W.ResizeObserver(fitH).observe(doc.body ?? root);
    },
    { once: true }
  );
}
function syncVizTheme(doc: Document) {
  doc.documentElement.dataset.theme = document.documentElement.dataset.theme === 'night' ? 'night' : 'paper';
}
new MutationObserver(() => {
  document.querySelectorAll<HTMLIFrameElement>('.viz-frame iframe[src]').forEach((f) => {
    try {
      if (f.contentDocument?.documentElement) syncVizTheme(f.contentDocument);
    } catch {
      /* 다른 사이트의 그림은 건드리지 않음 */
    }
  });
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ================================================================ 상태 */
/**
 * 읽는 기사에서 둘 이상 떨어진 기사는 배치·그리기를 건너뜀(content-visibility) — 어차피 화면 밖이고 inert.
 * 지면 하나에 수식이 많은 기사가 여러 편이라, 문서가 바뀔 때·화면 크기가 바뀔 때의 레이아웃이 크게 줄어듦.
 * 바로 옆 기사는 그려 둬서 옆으로 옮겨 갈 때 늦게 그려지지 않음
 */
function markFar(i: number) {
  S!.arts.forEach((a, k) => a.classList.toggle('is-far', Math.abs(k - i) > 1));
}

function fit() {
  const s = S!;
  s.root.style.setProperty('--hcur', `${Math.max(s.H, s.arts[s.cur].offsetHeight)}px`);
}

function enterReading(i: number, scroll: number | null = 0) {
  const s = S!;
  s.mode = 'reading';
  s.cur = i;
  s.root.classList.remove('is-ov', 'is-zoom');
  s.strip.style.opacity = '';
  s.row.style.clipPath = '';
  if (s.sheet) s.sheet.style.clipPath = '';
  s.px = s.pw - s.colX[i];
  s.py = 0;
  s.row.style.transform = `translateX(${s.px}px)`;
  s.arts.forEach((a, k) => {
    a.classList.toggle('is-cur', k === i);
    a.inert = k !== i;
  });
  markFar(i);
  fit();
  if (scroll !== null) window.scrollTo({ top: scroll, left: 0, behavior: 'instant' as ScrollBehavior });
  peekState(i);
  setPeeks(1);
  mountMedia(i);
  const a = s.arts[i];
  if (a.dataset.href && location.pathname.replace(/\/+$/, '') !== a.dataset.href) {
    history.replaceState(history.state, '', a.dataset.href);
  }
  if (a.dataset.docTitle) document.title = a.dataset.docTitle;
}

/** 같은 지면의 이웃 기사로 — 확대한 채로 옆으로. 연달아 누르면 진행 중인 이동을 이어받아 바로 다음 칸으로 */
function panTo(j: number) {
  const s = S;
  if (!s || j < 0 || j >= s.arts.length) return;
  // 지나갈 기사와 도착할 기사는 미리 그려 둠 (멀리 떨어진 기사는 평소에 그리지 않음 — markFar)
  for (let k = Math.max(0, Math.min(s.cur, j) - 1); k <= Math.min(s.arts.length - 1, Math.max(s.cur, j) + 1); k++) s.arts[k].classList.remove('is-far');
  if (s.mode === 'reading') {
    if (j === s.cur) return;
    const y = window.scrollY;
    mountMedia(null);
    s.px = s.pw - s.colX[s.cur];
    s.py = -y;
    s.row.style.transform = `translate(${s.px}px, ${s.py}px)`;
    s.root.style.setProperty('--hcur', `${Math.max(s.H + y, s.arts[s.cur].offsetHeight, s.arts[j].offsetHeight)}px`);
    instantTop();
  } else if (s.mode !== 'pan' || j === s.cur) return;
  if (!motionOK()) return enterReading(j);
  // 옆으로 옮겨 가는 중이면 지금 자리에서 이어받음 (자리를 먼저 적고 걷어 같은 프레임 안에서 바뀜)
  if (panPlay) {
    const at = panNow(panPlay);
    s.px = at.x;
    s.py = at.y;
    s.row.style.transform = `translate(${s.px}px, ${s.py}px)`;
    stopPan();
  }
  const dur = PAN * Math.min(2.2, 1 + 0.3 * (Math.abs(j - s.cur) - 1));
  const play: PanPlay = { a: null!, x0: s.px, y0: s.py, x1: s.pw - s.colX[j] };
  s.cur = j;
  s.arts.forEach((a, k) => (a.inert = k !== j));
  peekState(j, true);
  s.mode = 'pan';
  const frames: Keyframe[] = [];
  for (let k = 0; k <= PAN_SAMPLES; k++) {
    const { x, y } = panAt(play, k / PAN_SAMPLES);
    frames.push({ offset: k / PAN_SAMPLES, transform: `translate(${x}px, ${y}px)` });
  }
  play.a = s.row.animate(frames, { duration: dur, easing: 'linear', fill: 'both' });
  panPlay = play;
  play.a.finished.then(
    () => {
      if (panPlay !== play) return;
      panPlay = null;
      enterReading(j); // 마지막 자리를 인라인 스타일로 적은 뒤
      play.a.cancel(); // 애니메이션을 걷음
    },
    () => {}
  );
}

/* ================================================================ 넘김 엔진이 부르는 것 */
/** 지금 문서에 펼친 지면이 있으면 준비(이미 준비돼 있으면 그대로) */
function dropSpread() {
  S?.ro.disconnect();
  S = null;
}
export function ensureSpread(): boolean {
  const root = document.querySelector<HTMLElement>('[data-spread]');
  if (!root) {
    dropSpread();
    return false;
  }
  if (S?.root !== root) {
    S?.ro.disconnect();
    setup(root);
  }
  return true;
}

/** 좁은 화면: 지면(개관)을 거치지 않고 문서가 바뀌자마자 읽기 상태로 (넘기는 종이가 그 모습 위에 내려앉음) */
export function spreadReadNow(): boolean {
  if (!ensureSpread()) return false;
  enterReading(S!.cur, 0);
  return true;
}

/** ↓/↑ 읽기 키(src/lib/pageturn.ts)가 쓰는 지금 상태: 몇 번째 기사인지, 기사가 몇 편인지 */
export function spreadReadState() {
  const s = S;
  if (!s || !s.root.isConnected) return null;
  return { cur: s.cur, count: s.arts.length, mode: s.mode };
}
/** 같은 지면의 j번째 기사로 옆으로 옮겨 감 */
export function spreadPan(j: number) {
  panTo(j);
}

/** 읽는 중(또는 이웃 기사로 옮겨 가는 중)인 펼친 지면이 있는지 */
export function spreadActive() {
  return !!S && S.root.isConnected && (S.mode === 'reading' || S.mode === 'pan');
}

/** 표지에서 넘어와 도착: 지면을 화면 전체에 깔아 둠(아직 확대 전) */
export function spreadArrive(): boolean {
  const s = S;
  if (!s) return false;
  stop();
  // 방금 준비했으면 이미 짜여 있음 — 같은 화면 크기면 다시 짜지 않음
  const r = anchorRect();
  if (!s.sheet || r.width !== s.rect.width || r.height !== s.rect.height) {
    s.rect = r;
    buildOverview();
  }
  s.mode = 'ov';
  s.root.classList.add('is-ov');
  s.root.classList.remove('is-zoom');
  s.strip.style.opacity = '0';
  setPeeks(0);
  peekState(s.cur);
  applyCam(camArrive());
  return true;
}

/** 지면 → 고른 기사 상자로 확대해 들어가 읽기 띠로 */
export function spreadZoomIn() {
  const s = S;
  if (!s || s.mode !== 'ov') return;
  s.sheet!.style.clipPath = '';
  const i = s.cur;
  if (!motionOK()) return enterReading(i);
  const b = s.blocks[i];
  const mark = s.sheet!.querySelector<HTMLElement>('.ov-mark')!;
  Object.assign(mark.style, { left: `${b.x - 5}px`, top: `${b.y - 5}px`, width: `${b.w + 10}px`, height: `${b.h + 10}px` });
  s.root.classList.add('is-zoom');
  const A = camArrive();
  const B = camBlock(i);
  s.mode = 'zoom';
  // 시작 상태를 먼저 적어 둠 (읽기 띠는 상자에 붙여, 잘라 낼 틀은 내내 같음)
  applyCam(A);
  glue(i, 0, 0);
  setPeeks(0);
  const T = HOLD + ZOOM_IN;
  const at = (p: number) => {
    const t = p * T;
    return { t, e: easeZoom(clamp((t - HOLD) / ZOOM_IN)) };
  };
  playZoom(
    T,
    [
      { el: s.sheet!, frame: (p) => ({ transform: camTransform(zoomCam(A, B, at(p).e)) }) },
      { el: s.row, frame: (p) => ({ transform: glueTransform(i, 0, zoomCam(A, B, at(p).e)) }) },
      // 지면 상자(여러 단) → 읽기 띠(한 단): 확대 후반 절반에 걸쳐 서서히 겹쳐 바꿈
      { el: s.strip, frame: (p) => ({ opacity: clamp((at(p).e - 0.42) / 0.5) }) },
      ...[s.peek, s.peekL, s.index].filter((el): el is HTMLElement => !!el).map((el) => ({ el, frame: (p: number) => ({ opacity: clamp((at(p).e - 0.78) / 0.22) }) })),
      {
        el: mark,
        frame: (p) => {
          const { t, e } = at(p);
          return { opacity: t < HOLD ? clamp(t / 120) : clamp(1 - e * 3) };
        },
      },
    ],
    () => {
      mark.style.opacity = '0';
      applyCam(B);
      enterReading(i);
    }
  );
}

/** 읽기 → 기사 상자로 물러나며 지면이 드러남. 끝나면 지면이 표지 자리에 놓여 있음 */
export function spreadZoomOut(): Promise<void> {
  const s = S;
  if (!s) return Promise.resolve();
  if (s.mode === 'pan') {
    const j = s.cur;
    stop();
    enterReading(j);
  }
  if (s.mode !== 'reading') return Promise.resolve();
  const i = s.cur;
  mountMedia(null);
  // 기사 아래쪽을 읽던 중이면 먼저 기사 머리까지 빠르게 되감은 뒤 물러남
  // (지면 상자에는 기사 앞부분만 실려 있어, 읽던 자리에서 바로 물러나면 머리로 툭 튀어 보임)
  const y0 = window.scrollY;
  if (y0 > 40 && motionOK()) {
    s.mode = 'zoom';
    const dur = Math.min(560, 260 + y0 * 0.12);
    s.root.style.setProperty('--hcur', `${Math.max(s.H + y0, s.arts[i].offsetHeight)}px`);
    instantTop();
    const from = `translate(${s.px}px, ${-y0}px)`;
    const to = `translate(${s.px}px, 0px)`;
    s.row.style.transform = from;
    return s.row
      .animate([{ transform: from }, { transform: to }], { duration: dur, easing: 'cubic-bezier(0.35, 0, 0.2, 1)' })
      .finished.catch(() => {})
      .then(() => {
        s.row.style.transform = to;
        s.mode = 'reading';
        return spreadZoomOut();
      });
  }
  const y = window.scrollY;
  s.root.classList.add('is-zoom');
  instantTop();
  const A = camBlock(i);
  const O = camArrive();
  applyCam(A);
  glue(i, y, 1);
  s.mode = 'zoom';
  const finish = () => {
    s.mode = 'ov';
    s.root.classList.add('is-ov');
    s.root.classList.remove('is-zoom');
    s.strip.style.opacity = '0';
    setPeeks(0);
    applyCam(O);
  };
  if (!motionOK()) {
    finish();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const E = (p: number) => easeZoomOut(p);
    playZoom(
      ZOOM_OUT,
      [
        { el: s.sheet!, frame: (p) => ({ transform: camTransform(zoomCam(A, O, E(p))) }) },
        { el: s.row, frame: (p) => ({ transform: glueTransform(i, y, zoomCam(A, O, E(p))) }) },
        { el: s.strip, frame: (p) => ({ opacity: 1 - clamp(E(p) / 0.5) }) },
        ...[s.peek, s.peekL, s.index].filter((el): el is HTMLElement => !!el).map((el) => ({ el, frame: (p: number) => ({ opacity: 1 - clamp(E(p) / 0.2) }) })),
      ],
      () => {
        finish();
        resolve();
      }
    );
  });
}

/** 지금 보이는 지면 그대로의 정지 복제본 (화면 전체 크기) */
export function spreadSnapshot(rest = false): HTMLElement {
  const c = staticCopy(S!.ov);
  c.classList.add('pt-ov');
  // rest: 물러나기가 끝났을 때의 모습(표지 자리에 놓인 지면) — 물러나는 동안 미리 만들 때 씀
  const sheet = c.querySelector<HTMLElement>('.ov-sheet');
  if (rest && sheet) sheet.style.transform = camTransform(camArrive());
  return c;
}

/* ================================================================ 입력 */
export function initSpread() {
  const root = document.querySelector<HTMLElement>('[data-spread]');
  if (!root) {
    dropSpread();
    return;
  }
  // 넘김 엔진이 이미 도착 연출을 시작했으면 그대로 둠
  if (S?.root === root && S.mode !== 'reading') return;
  if (S?.root !== root) {
    S?.ro.disconnect();
    setup(root);
  }
  enterReading(S!.cur, null);
}

const typing = (t: EventTarget | null) =>
  !!(t as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"], .slide-deck, iframe');

// 캡처 단계: 라우터(ClientRouter)가 링크를 문서 이동으로 가로채기 전에 처리
document.addEventListener(
  'click',
  (e) => {
  const s = S;
  if (!s || !s.root.isConnected || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const t = e.target as Element | null;
  const flip = t?.closest?.<HTMLElement>('[data-theme-flip]');
  if (flip && s.root.contains(flip)) {
    e.preventDefault();
    flipTheme(flip);
    return;
  }
  const go = t?.closest?.<HTMLElement>('[data-go]');
  if (go && s.root.contains(go)) {
    e.preventDefault();
    panTo(Number(go.dataset.go));
    return;
  }
  // 세로 제목 여백의 빈 곳을 눌러도 옆 기사로 — 넓은 화면: 지금 기사 제목보다 왼쪽이면 이전, 오른쪽이면 다음 /
  // 폰: 왼쪽 여백이면 이전, 오른쪽 여백이면 다음
  const side = t?.closest?.<HTMLElement>('.sp-peek');
  if (side && s.root.contains(side) && !side.classList.contains('none')) {
    const cur = side.querySelector<HTMLElement>('.ttl.is-cur');
    const r = cur?.getBoundingClientRect();
    const dir = r ? (e.clientX < r.left ? -1 : e.clientX > r.right ? 1 : 0) : side.classList.contains('l') ? -1 : 1;
    if (dir) {
      e.preventDefault();
      panTo(s.cur + dir);
    }
  }
  },
  true
);

addEventListener(
  'pointerdown',
  (e) => {
    // 확대·축소 중이면 끝 장면으로 건너뜀. 누를 때는 읽기 띠가 아직 눌리지 않는 상태라,
    // 손을 뗄 때 그 자리의 링크·단추를 대신 눌러 줌 (한 번 클릭으로 바로 동작)
    if (S && skip()) skippedAt = { x: e.clientX, y: e.clientY };
  },
  true
);
let skippedAt: { x: number; y: number } | null = null;
addEventListener(
  'pointerup',
  (e) => {
    const at = skippedAt;
    skippedAt = null;
    if (!at || Math.hypot(e.clientX - at.x, e.clientY - at.y) > 8) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('a[href], button');
    if (el) requestAnimationFrame(() => el.click());
  },
  true
);
addEventListener('wheel', () => S && skip(), { passive: true });

addEventListener('keydown', (e) => {
  const s = S;
  if (!s || !s.root.isConnected || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
  if (skip()) return;
  if (typing(e.target) || document.fullscreenElement) return;
  if (s.mode !== 'reading' && s.mode !== 'pan') return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    panTo(s.cur + (e.key === 'ArrowRight' ? 1 : -1));
  } else if (e.key === 'Escape' && s.root.dataset.cover) {
    navigate(s.root.dataset.cover);
  }
});

let rz = 0;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = window.setTimeout(() => {
    const s = S;
    if (!s || !s.root.isConnected) return;
    if (s.mode === 'pan') skip(), stop(), enterReading(s.cur);
    if (s.mode !== 'reading') return;
    const y = window.scrollY;
    layout();
    enterReading(s.cur, y);
  }, 150);
});
