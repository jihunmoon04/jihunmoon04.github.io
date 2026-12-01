/**
 * 종이 넘김 엔진 — 신문의 모든 면 이동을 같은 넘김으로. 화면 가운데를 접는 선으로 삼아 책처럼 넘깁니다.
 *
 * - 평소에는 화면 전체가 한 장. 넘길 때만 가운데 선이 생기고,
 *   앞으로: 오른쪽 절반이 들려 왼쪽으로 넘어감(앞면 = 지금 면의 오른쪽 절반, 뒷면 = 다음 면의 왼쪽 절반)
 *   뒤로:   왼쪽 절반이 들려 오른쪽으로 돌아옴(뒷면 = 지금 면의 왼쪽 절반, 앞면 = 이전 면의 오른쪽 절반)
 * - 판자처럼 통째로 돌지 않도록 한 장을 세로 띠 여러 개로 나눠 이어 붙임: 끝단이 먼저 들리고 먼저 내려앉아
 *   종이가 휘어 보이고, 띠마다 기울기에 따라 그늘이 달라짐
 * - 움직임은 브라우저 합성 단계(Web Animations)에서 돌아감 — 문서가 바뀌거나 스크립트가 바빠도 끊기지 않음
 * - 넘어가는 장수 = 면 순서(1면 → 2면 → 2-A … → 3면 …)에서의 거리 (이웃한 면은 한 장, 최대 6장)
 * - 속지(펼친 지면)는 기사 여러 편이 한 면 — 같은 지면의 기사끼리는 넘기지 않음(src/lib/spread.ts가 옆으로 옮김)
 * - 표지 → 속지: 문서가 바뀌면 넘어가는 종이 밑에 실제 펼친 지면이 깔리고, 다 넘어가면 고른 기사 상자로 확대
 *   속지 → 표지: 실제 지면으로 물러난 뒤(그때까지 문서 교체를 미룸) 넘김
 * - 넘기는 도중에 또 넘기면 기다리지 않고 바로 다음 장이 함께 넘어감 (여러 장이 동시에 움직임)
 * - 표지 양옆 가장자리를 누르거나(끌어도 같음) ←/→ 키를 누르면 이웃한 표지로 — 넘어가는 모양은 늘 같음
 *
 * 연출은 <html> 바로 아래의 층(.pt-layer)에 그려서, 문서가 바뀌어도 끊기지 않습니다.
 * 아직 받지 못한 면은 '글자가 빼곡한 면'으로 그렸다가, 문서가 바뀌는 즉시 실제 면으로 바꿉니다.
 */
import { navigate } from 'astro:transitions/client';
import { prefetch } from 'astro:prefetch';
import { fitCover } from '@/lib/fit';
import { ensureSpread, rememberEntry, spreadActive, spreadArrive, spreadPan, spreadReadNow, spreadReadState, spreadSnapshot, spreadZoomIn, spreadZoomOut } from '@/lib/spread';

type Kind = 'cover' | 'inner';

const LEAF = 860; // 한 장이 넘어가는 시간
const STAG = 90; // 여러 장일 때 다음 장이 뒤따르는 간격
const MAX_LEAVES = 6;
const EDGE = 48; // 표지 양옆 가장자리 띠(px)
const SEGS_WIDE = 8; // 한 장을 나누는 세로 띠 수
const SEGS_NARROW = 4; // 좁은 화면(절반 폭이 360px 미만): 띠가 좁아 4개로도 휘어 보임 — 복제·레이어가 절반
const BEND = 52; // 끝단이 접히는 선보다 앞서 도는 최대 각도
const SAMPLES = 36; // 움직임을 미리 계산해 두는 장면 수

const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => matchMedia('(min-width: 720px)').matches;
/**
 * 화면 크기 — 넘김 층(화면에 고정, inset 0)의 폭 = 스크롤바 자리를 뺀 화면 폭.
 * 한 번 재서 써야 함: 면을 쌓는 도중에 다시 재면 그때마다 레이아웃을 통째로 다시 계산해 넘김 시작이 늦어짐
 */
let vw = 0;
let vh = 0;
function measure() {
  vw = getLayer().clientWidth || document.documentElement.clientWidth;
  vh = window.innerHeight;
}
const W = () => vw || (measure(), vw);
const H = () => vh || (measure(), vh);
addEventListener('resize', () => (vw = vh = 0));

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
    for (let k = 0; k < 24; k++) {
      const m = (lo + hi) / 2;
      if (X(m) < x) lo = m;
      else hi = m;
    }
    return Y((lo + hi) / 2);
  };
}
/** 천천히 들렸다가 가속하고, 부드럽게 내려앉음 (중간에 속도가 튀지 않음) */
const easeTurn = bezier(0.45, 0.02, 0.26, 1);

/* ------------------------------------------------------------------ 면 순서 */
/** 면마다 속한 주소들 (표지 = 하나, 펼친 지면 = 기사 수만큼) */
let order: { h: string[]; k: Kind }[] = [];
function readOrder() {
  try {
    order = JSON.parse(document.getElementById('paper-order')?.textContent || '[]');
  } catch {
    order = [];
  }
}
const indexOf = (path: string) => {
  const p = norm(path);
  return order.findIndex((o) => o.h.includes(p));
};
const onSpread = () => !!document.querySelector('[data-spread]');
/** 가장 최근 이동의 목적지 (문서가 아직 안 바뀌었어도) */
let logical = norm(location.pathname);

/* ------------------------------------------------------------------ 그리는 층 */
let layer: HTMLElement | null = null;
function getLayer() {
  if (!layer || !layer.isConnected) {
    layer = document.createElement('div');
    layer.className = 'pt-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.documentElement.append(layer);
  }
  return layer;
}

/* ------------------------------------------------------------------ 면 모양 (모두 화면 전체 크기) */
/** 화면 전체 크기의 틀에 담음 */
function wrapPage(el: HTMLElement) {
  const box = document.createElement('div');
  box.className = 'pt-page';
  Object.assign(box.style, { width: `${W()}px`, height: `${H()}px` });
  box.append(el);
  return box;
}

/**
 * root를 깊게 복제하되 skip에 든 요소(와 그 안)는 뺌 — 빼는 요소의 조상만 한 겹씩 복제하고
 * 나머지 가지는 통째로(브라우저의 깊은 복제) 복제해, 크기가 큰 문서도 필요한 만큼만 만듦
 */
function cloneExcept<T extends Element>(root: T, skip: Set<Element>): T {
  if (!skip.size) return root.cloneNode(true) as T;
  const path = new Set<Element>();
  skip.forEach((n) => {
    for (let p = n.parentElement; p && !path.has(p); p = p.parentElement) {
      path.add(p);
      if (p === root) break;
    }
  });
  const rec = (el: Element): Element => {
    const c = el.cloneNode(false) as Element;
    el.childNodes.forEach((ch) => {
      if (ch.nodeType !== 1) c.appendChild(ch.cloneNode(true));
      else if (!skip.has(ch as Element)) c.appendChild(path.has(ch as Element) ? rec(ch as Element) : ch.cloneNode(true));
    });
    return c;
  };
  return rec(root) as T;
}

/** 화면에 그대로 보이되 움직이지 않는 복제본 (skip: 빼고 복제할 요소) */
function staticClone(el: HTMLElement, skip?: Set<Element>) {
  const c = skip ? cloneExcept(el, skip) : (el.cloneNode(true) as HTMLElement);
  c.querySelectorAll('iframe, video, audio, canvas').forEach((n) => {
    const d = document.createElement('div');
    d.className = 'pt-ph';
    n.replaceWith(d);
  });
  [...c.querySelectorAll('astro-island, astro-slot, astro-static-slot')].reverse().forEach((n) => {
    const d = document.createElement('div');
    d.style.display = 'contents';
    while (n.firstChild) d.append(n.firstChild);
    n.replaceWith(d);
  });
  c.querySelectorAll('script').forEach((n) => n.remove());
  c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  c.removeAttribute('id');
  return c;
}

/** 띠 밖이면 그리지 않을 덩어리 (자리는 그대로 두므로 나머지 배치는 같음) */
const BLOCKS = '.card, .plate, .banner, .masthead, .mh-compact, .front > .col, .folio, .stats, .items > li, .files > li';

/** 지금 화면에 보이는 면 그대로 */
function pageFace() {
  const sheet = document.querySelector<HTMLElement>('.desk .sheet');
  if (!sheet) return greekFace('cover');
  const r = sheet.getBoundingClientRect();
  const copy = staticClone(sheet);
  // 덩어리(카드·도판·머리 등)마다 화면상 가로 범위를 적어 둠 → 띠에 담을 때 띠 밖의 덩어리는 그리지 않음
  const live = sheet.querySelectorAll<HTMLElement>(BLOCKS);
  const cl = copy.querySelectorAll<HTMLElement>(BLOCKS);
  if (live.length === cl.length) {
    live.forEach((el, i) => {
      const b = el.getBoundingClientRect();
      cl[i].dataset.ptx = `${Math.round(b.left)} ${Math.round(b.right)}`;
    });
  }
  Object.assign(copy.style, { position: 'absolute', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: '0' });
  let node: HTMLElement = copy;
  // 표지는 .book 안에서만 적용되는 규칙(면 번호 줄 등)이 있어 같은 틀로 감쌈
  if (sheet.closest('.book')) {
    const book = document.createElement('div');
    book.className = 'book settled';
    const page = document.createElement('section');
    page.className = 'page';
    page.setAttribute('data-current', '');
    page.append(copy);
    book.append(page);
    node = book;
  }
  return wrapPage(node);
}

/** 펼친 지면을 읽는 모습 그대로 (좁은 화면: 지면 개관 대신 이 모습으로 넘김) */
function readingFace() {
  const sp = document.querySelector<HTMLElement>('[data-spread]');
  if (!sp) return greekFace('inner');
  const r = sp.getBoundingClientRect();
  // 보이는 것만 복제: 지면에는 기사 여러 편(수식 포함, 태그 수만 개)이 다 들어 있지만 화면엔 지금 기사뿐.
  // 옆 기사 · 숨은 지면(개관) · 지금 기사에서 화면 아래로 벗어난 덩어리는 뺌 (뒤쪽만 빼므로 남은 것의 자리는 같음)
  const skip = new Set<Element>(sp.querySelectorAll('.sp-art:not(.is-cur), .sp-ov'));
  const bottom = window.innerHeight;
  sp.querySelectorAll('.sp-art.is-cur > .a-body > *, .sp-art.is-cur .prose > *').forEach((n) => {
    if (n.getBoundingClientRect().top > bottom) skip.add(n);
  });
  const c = staticClone(sp, skip);
  // 복제본이 실제 지면으로 오인되지 않게 (지면 찾기는 [data-spread]로 함)
  c.removeAttribute('data-spread');
  Object.assign(c.style, { position: 'absolute', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, margin: '0' });
  return wrapPage(c);
}

/** 글자가 빼곡히 찬 면 (지나가는 면 · 아직 받지 못한 면) */
function greekFace(kind: Kind) {
  const d = document.createElement('div');
  d.className = `pt-greek pt-greek-${kind}`;
  d.innerHTML =
    kind === 'cover'
      ? '<div class="g-mast">THE MOON LEDGER</div><div class="g-rule"></div><div class="g-head"></div><div class="g-cols"><span></span><span class="g-pic"></span><span></span><span></span></div>'
      : '<div class="g-strip"><b>THE MOON LEDGER</b><i></i></div><div class="g-kick"></div><div class="g-title"></div><div class="g-title short"></div><div class="g-deck"></div><div class="g-body"><span></span><span></span></div>';
  return wrapPage(d);
}

/** 화면 전체 면을 x0부터 보이는 창에 담음 */
function windowOf(page: HTMLElement, x0: number) {
  const h = document.createElement('div');
  h.className = 'pt-half';
  page.style.left = `${-x0}px`;
  h.append(page);
  return h;
}
/** 화면 전체 면에서 왼쪽/오른쪽 절반만 */
const halfOf = (page: HTMLElement, side: 'l' | 'r') => windowOf(page, side === 'l' ? 0 : W() / 2);

/** 넘어가는 동안 제자리에 깔려 있는 절반 */
function makeBase(side: 'l' | 'r', content: HTMLElement, z: number) {
  const el = document.createElement('div');
  el.className = `pt-base ${side}`;
  Object.assign(el.style, { left: side === 'l' ? '0px' : `${W() / 2}px`, width: `${W() / 2}px`, height: `${H()}px`, zIndex: String(z) });
  el.append(content);
  return el;
}

/* ------------------------------------------------------------------ 한 장 = 세로 띠 여러 개를 이어 붙인 종이 */
/** 그늘은 띠 양끝에 하나씩(안쪽으로 옅어지는 층) — 이웃 띠와 끝 값이 같아 이음매 없이 이어짐 */
type Seg = { el: HTMLElement; front: HTMLElement; back: HTMLElement; sh: { fl: HTMLElement; fr: HTMLElement; bl: HTMLElement; br: HTMLElement } };
type Leaf = { el: HTMLElement; segs: Seg[]; anims: Animation[]; delay: number; dur: number; a0: number; a1: number };
const leafOf = new WeakMap<HTMLElement, Leaf>();

function makeFace(cls: string) {
  const f = document.createElement('div');
  f.className = `pt-face ${cls}`;
  const content = document.createElement('div');
  content.className = 'pt-content';
  const l = document.createElement('i');
  l.className = 'pt-shade l';
  const r = document.createElement('i');
  r.className = 'pt-shade r';
  f.append(content, l, r);
  return { f, content, l, r };
}

/**
 * 화면 오른쪽 절반 자리에서 가운데 선을 축으로 도는 한 장.
 * 띠 i는 띠 i-1의 오른쪽 끝에 붙어(자식으로) 상대 각도만큼 더 꺾임 → 이어진 곡면
 */
function makeLeaf(front: () => HTMLElement, back: () => HTMLElement) {
  const w = W() / 2;
  const SEGS = w < 360 ? SEGS_NARROW : SEGS_WIDE;
  const sw = w / SEGS;
  const el = document.createElement('div');
  el.className = 'pt-leaf';
  Object.assign(el.style, { left: `${w}px`, top: '0px', width: `${sw}px`, height: `${H()}px` });
  const segs: Seg[] = [];
  let parent: HTMLElement | null = null;
  for (let i = 0; i < SEGS; i++) {
    let seg = el;
    if (parent) {
      seg = document.createElement('div');
      seg.className = 'pt-seg';
      Object.assign(seg.style, { left: `${sw}px`, top: '0px', width: `${sw}px`, height: '100%' });
    }
    const F = makeFace('pt-front');
    const B = makeFace('pt-back');
    seg.prepend(F.f, B.f);
    if (parent) parent.append(seg);
    // 뒷면은 뒤집혀 있어 제 왼쪽이 띠의 오른쪽 끝
    segs.push({ el: seg, front: F.content, back: B.content, sh: { fl: F.l, fr: F.r, bl: B.r, br: B.l } });
    parent = seg;
  }
  const leaf: Leaf = { el, segs, anims: [], delay: 0, dur: LEAF, a0: 0, a1: 0 };
  leafOf.set(el, leaf);
  setFace(el, 'front', front);
  setFace(el, 'back', back);
  return el;
}

/** 한 장의 앞면/뒷면 그림을 바꿈 (띠마다 같은 면의 다른 부분이 보이도록 창을 옮김) */
function setFace(el: HTMLElement, which: 'front' | 'back', make: () => HTMLElement) {
  const leaf = leafOf.get(el);
  if (!leaf) return;
  const w = W() / 2;
  const n = leaf.segs.length;
  const sw = w / n;
  const first = make();
  // 띠마다 원본(first)에서 그 띠에 걸치는 것만 복제하고, 원본은 마지막 띠가 그대로 씀
  // (원본을 먼저 걷어 내면 다른 띠에 필요한 상자까지 빠지므로 마지막에)
  const ranges = leaf.segs.map((_, i) => {
    // 띠는 이웃과 1px씩 겹쳐 이음매가 보이지 않게(.pt-face가 양옆으로 1px 넓음)
    const x0 = (which === 'front' ? w + i * sw : w - (i + 1) * sw) - 1;
    return [x0, x0 - 4, x0 + sw + 6] as const;
  });
  const pages = ranges.map(([, a, b], i) => (i === n - 1 ? first : stripCopy(first, a, b)));
  leaf.segs.forEach((s, i) => {
    const [x0, a, b] = ranges[i];
    prune(pages[i], a, b);
    (which === 'front' ? s.front : s.back).replaceChildren(windowOf(pages[i], x0));
  });
}

/**
 * 띠 하나에 담을 면 복제본 — 펼친 지면(개관)은 상자가 모두 제자리(px)에 놓여 있어,
 * 띠에 걸치지 않는 상자는 아예 복제하지 않음 (지면 전체를 띠 수만큼 복제한 뒤 걷어 내는 것보다 훨씬 가벼움)
 */
function stripCopy(page: HTMLElement, x0: number, x1: number) {
  const sheet = page.querySelector<HTMLElement>('.ov-sheet');
  if (!sheet) return page.cloneNode(true) as HTMLElement;
  const skip = new Set<Element>();
  for (const el of sheet.children as HTMLCollectionOf<HTMLElement>) if (outside(el, x0, x1)) skip.add(el);
  return cloneExcept(page, skip);
}
const outside = (el: HTMLElement, x0: number, x1: number) => {
  const l = parseFloat(el.style.left);
  const w = parseFloat(el.style.width) || 0;
  return !Number.isNaN(l) && (l + w < x0 || l > x1);
};

/**
 * 띠 하나에 담을 면에서 그 띠에 걸치지 않는 상자를 걷어 냄 — 펼친 지면은 상자가 모두 제자리(px)에 놓여 있어
 * 걷어 내도 남은 상자의 자리가 그대로임. 복제본마다 레이아웃·그리기 양이 크게 줄어 문서가 바뀌는 순간이 가벼워짐
 */
function prune(page: HTMLElement, x0: number, x1: number) {
  page.querySelectorAll<HTMLElement>('.ov-sheet > *').forEach((el) => {
    if (outside(el, x0, x1)) el.remove();
  });
  // 표지는 흐름 배치라 걷어 내면 자리가 바뀜 — 대신 띠 밖의 덩어리는 그리지만 않음(visibility)
  page.querySelectorAll<HTMLElement>('[data-ptx]').forEach((el) => {
    const [l, r] = el.dataset.ptx!.split(' ').map(Number);
    if (r < x0 || l > x1) el.style.visibility = 'hidden';
  });
}

/** 진행도 p(0~1)에서 띠마다의 절대 각도 — 끝단일수록 앞서 돌고, 바닥(0° / -180°)을 넘지 않음 */
function segAngles(a0: number, a1: number, p: number, n: number) {
  const e = easeTurn(p);
  const base = a0 + (a1 - a0) * e;
  const lift = Math.sin(Math.PI * e) * BEND;
  const dir = a1 < a0 ? -1 : 1;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const prof = Math.pow((i + 1) / n, 1.7);
    const a = base + dir * lift * prof;
    out.push(dir < 0 ? Math.max(-180, a) : Math.min(0, a));
  }
  return { base, angles: out };
}
const rad = (d: number) => (d * Math.PI) / 180;
const shadeFront = (a: number) => (Math.abs(a) <= 90 ? 0.34 * Math.sin(rad(Math.abs(a))) : 0);
const shadeBack = (a: number) => (Math.abs(a) > 90 ? 0.3 * Math.sin(rad(Math.abs(a))) : 0);

/** 미리 계산한 장면으로 한 장을 넘김. 끝나면 resolve */
function animateLeaf(el: HTMLElement, a0: number, a1: number, delay: number, z: (a: number) => number) {
  const leaf = leafOf.get(el)!;
  const n = leaf.segs.length;
  const persp = Math.round((W() / 2) * 3.2);
  const segFrames: Keyframe[][] = leaf.segs.map(() => []);
  // [띠][fl, fr, bl, br] 그늘 장면
  const sh: Keyframe[][][] = leaf.segs.map(() => [[], [], [], []]);
  let p90 = 0.5;
  let prevBase = a0;
  for (let k = 0; k <= SAMPLES; k++) {
    const p = k / SAMPLES;
    const { base, angles } = segAngles(a0, a1, p, n);
    if ((prevBase + 90) * (base + 90) <= 0 && k > 0) p90 = p;
    prevBase = base;
    angles.forEach((a, i) => {
      const rel = i === 0 ? a : a - angles[i - 1];
      segFrames[i].push({ offset: p, transform: i === 0 ? `perspective(${persp}px) rotateY(${a.toFixed(2)}deg)` : `rotateY(${rel.toFixed(2)}deg)` });
      // 띠 양끝의 기울기 = 이웃 띠와의 평균 (접히는 선 쪽 끝은 첫 띠 그대로)
      const aL = i === 0 ? a : (a + angles[i - 1]) / 2;
      const aR = i === n - 1 ? a : (a + angles[i + 1]) / 2;
      [shadeFront(aL), shadeFront(aR), shadeBack(aL), shadeBack(aR)].forEach((v, j) => sh[i][j].push({ offset: p, opacity: v.toFixed(3) }));
    });
  }
  const opts: KeyframeAnimationOptions = { duration: LEAF, delay, easing: 'linear', fill: 'both' };
  const zA = z(a0);
  const zB = z(a1);
  leaf.anims = [
    ...leaf.segs.map((s, i) => s.el.animate(segFrames[i], opts)),
    ...leaf.segs.flatMap((s, i) => [s.sh.fl, s.sh.fr, s.sh.bl, s.sh.br].map((el, j) => el.animate(sh[i][j], opts))),
    // 한가운데(세운 자리)를 지날 때 쌓이는 순서가 바뀜
    el.animate(
      [
        { offset: 0, zIndex: zA },
        { offset: Math.max(0, p90 - 0.001), zIndex: zA },
        { offset: p90, zIndex: zB },
        { offset: 1, zIndex: zB },
      ],
      opts
    ),
  ];
  Object.assign(leaf, { delay, dur: LEAF, a0, a1 });
  el.style.zIndex = String(zA);
  return leaf.anims[0].finished.then(
    () => {},
    () => {}
  );
}
/** 지금 접히는 선 쪽 각도 (문서가 바뀐 순간 마지막 장이 어느 쪽 면을 보이고 있는지) */
function angleOf(el: HTMLElement) {
  const leaf = leafOf.get(el);
  if (!leaf) return 0;
  const p = leaf.anims[0]?.effect?.getComputedTiming().progress ?? 0;
  return segAngles(leaf.a0, leaf.a1, clamp(p), leaf.segs.length).base;
}
function fade(el: HTMLElement, from: number, to: number, ms: number) {
  return el.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing: 'ease', fill: 'forwards' }).finished.catch(() => {});
}

/* ------------------------------------------------------------------ 한 번의 이동 */
type Tx = {
  box: HTMLElement;
  base: number;
  path: string;
  swapped: boolean;
  onSwap: (() => void)[];
  /** 다른 이동에 밀려 문서가 끝내 바뀌지 않음 */
  aborted?: boolean;
  /** 종이가 다 내려앉음 */
  landed?: boolean;
  /** 넘김을 걷고 정리 (한 번만) */
  cleanup?: () => void;
};
let seq = 0;
/** 아직 문서가 바뀌지 않은 이동들 (빠르게 연달아 넘기면 여러 개가 동시에 진행됨) */
const pending: Tx[] = [];
/** 화면에서 넘어가고 있는 이동 수 (↓/↑ 읽기는 넘김이 끝난 뒤에 다음 입력을 받음) */
let turning = 0;

function newTx(path: string, box?: HTMLElement): Tx {
  if (!box) {
    box = document.createElement('div');
    box.className = 'pt-tx';
    getLayer().append(box);
  }
  box.classList.remove('pt-warm');
  const tx: Tx = { box, base: ++seq * 1000, path, swapped: false, onSwap: [] };
  pending.push(tx);
  return tx;
}
const whenSwapped = (tx: Tx, f: () => void) => (tx.swapped ? f() : tx.onSwap.push(f));

/** 쌓이는 순서: 오른쪽(아직 안 넘긴)에서는 앞 장이 위, 왼쪽 더미에서는 나중에 넘긴 장이 위 */
const zFor = (tx: Tx, i: number, forward: boolean) => (a: number) =>
  forward ? (a > -90 ? tx.base + 100 - i : tx.base + 100 + i) : a < -90 ? tx.base + 100 - i : tx.base + 100 + i;

/** 펼친 지면에 도착: 실제 지면을 화면에 깔고 확대할 준비. 지면이 없으면 false */
const arrive = () => ensureSpread() && spreadArrive();

/* ------------------------------------------------------------------ 미리 만들어 둔 종이 (표지)
 * 넘기는 순간 지금 면을 여러 번 복제해 레이아웃·그리기까지 하면 넘김 시작이 늦어짐.
 * 표지가 뜨고 한가할 때 양쪽 방향의 첫 장과 깔리는 절반을 만들어 보이지 않게(투명) 층에 올려 둠 —
 * 넘길 때는 투명만 걷고 그대로 씀. 화면 크기·내용이 바뀌면 다시 만듦. (색은 문서의 변수를 따르므로 주간/야간은 그대로 맞음) */
type Warm = { box: HTMLElement; path: string; w: number; h: number; keepL: HTMLElement; keepR: HTMLElement; leafF: HTMLElement | null; leafB: HTMLElement | null };
let warm: Warm | null = null;
let warmTimer = 0;
function dropWarm() {
  warm?.box.remove();
  warm = null;
}
function prepare() {
  dropWarm();
  if (!wide() || !motionOK() || onSpread() || pending.length) return;
  if (!document.querySelector('.desk .sheet')) return;
  readOrder();
  const i = indexOf(location.pathname);
  if (i < 0) return;
  measure();
  const box = document.createElement('div');
  box.className = 'pt-tx pt-warm';
  const page = pageFace();
  const cur = () => page.cloneNode(true) as HTMLElement;
  const keepL = makeBase('l', halfOf(cur(), 'l'), 0);
  const keepR = makeBase('r', halfOf(cur(), 'r'), 0);
  const next = order[i + 1];
  const prev = order[i - 1];
  const leafF = next ? makeLeaf(cur, () => greekFace(next.k)) : null;
  const leafB = prev ? makeLeaf(() => greekFace(prev.k), cur) : null;
  box.append(keepL, keepR, ...[leafF, leafB].filter((x): x is HTMLElement => !!x));
  getLayer().append(box);
  warm = { box, path: norm(location.pathname), w: W(), h: H(), keepL, keepR, leafF, leafB };
}
/** 한가할 때 미리 만듦 (표지 맞춤·글꼴 적용이 끝난 뒤) */
function schedulePrepare(delay = 0) {
  clearTimeout(warmTimer);
  dropWarm();
  warmTimer = window.setTimeout(() => {
    const ric = (window as any).requestIdleCallback as ((cb: () => void, o?: { timeout: number }) => number) | undefined;
    if (ric) ric(prepare, { timeout: 1200 });
    else prepare();
  }, delay);
}
/** 지금 넘기려는 방향의 미리 만든 종이를 넘겨받음 (없거나 낡았으면 null) */
function takeWarm(forward: boolean) {
  const w = warm;
  warm = null;
  clearTimeout(warmTimer);
  if (!w) return null;
  const leaf = forward ? w.leafF : w.leafB;
  if (!leaf || w.path !== norm(location.pathname) || w.w !== W() || w.h !== H()) {
    w.box.remove();
    return null;
  }
  (forward ? w.keepR : w.keepL).remove();
  (forward ? w.leafB : w.leafF)?.remove();
  return { box: w.box, keep: forward ? w.keepL : w.keepR, leaf };
}

export function turnBeforePreparation(e: any) {
  readOrder();
  if (pending.length === 0) measure();
  const to = norm(e.to.pathname);
  const from = logical;
  const fi = indexOf(from);
  const ti = indexOf(to);
  const domIsFrom = indexOf(location.pathname) === fi && pending.length === 0;
  logical = to;
  // 속지의 '돌아가기'가 들어온 표지를 가리키도록
  if (fi >= 0 && ti >= 0 && order[fi].k === 'cover' && order[ti].k === 'inner') rememberEntry(order[fi].h[0], to);
  if (fi < 0 || ti < 0 || fi === ti || !motionOK()) {
    dropWarm();
    return;
  }
  e.direction = 'turn';
  const forward = ti > fi;
  const n = Math.min(MAX_LEAVES, Math.abs(ti - fi));
  const fromKind = order[fi].k;
  const toKind = order[ti].k;

  // 펼친 지면에서 떠남: 실제 지면으로 물러날 때까지 문서 교체를 미루고, 물러난 지면을 그대로 넘김.
  // 물러나는 동안(합성 단계에서 돌아감) 넘길 종이를 미리 만들어 두었다가 다 물러나면 바로 넘김
  if (fromKind === 'inner' && domIsFrom && spreadActive() && wide()) {
    dropWarm();
    const tx = newTx(to);
    const out = spreadZoomOut();
    const load = e.loader;
    e.loader = async () => {
      await Promise.all([load(), out]);
    };
    const start = buildTurn(tx, { forward, n, toKind, current: () => wrapPage(spreadSnapshot(true)) });
    out.then(start);
    return;
  }
  const w = domIsFrom ? takeWarm(forward) : (dropWarm(), null);
  const tx = newTx(to, w?.box);
  buildTurn(tx, { forward, n, toKind, current: () => (!domIsFrom ? greekFace(fromKind) : onSpread() ? readingFace() : pageFace()), warm: w })();
}

type TurnOpts = {
  forward: boolean;
  n: number;
  toKind: Kind;
  /** 지금 면 (화면 전체) */
  current: () => HTMLElement;
  /** 미리 만들어 둔 첫 장과 깔린 절반 */
  warm?: { keep: HTMLElement; leaf: HTMLElement } | null;
};

/** 넘길 종이를 쌓아 두고(아직 투명), 넘기기 시작하는 함수를 돌려줌 */
function buildTurn(tx: Tx, o: TurnOpts) {
  const { forward, n, toKind } = o;
  tx.box.style.opacity = '0';
  // 지금 면은 한 번만 복제해 두고 이후엔 그 복제본을 다시 복제
  let cur: HTMLElement | null = null;
  const curFace = () => {
    if (!cur) cur = o.current();
    return cur.cloneNode(true) as HTMLElement;
  };
  // 면 k (0 = 지금 면, n = 도착할 면, 그 사이는 지나가는 면)
  const face = (k: number) => (k === 0 ? curFace() : greekFace(k === n ? toKind : 'cover'));
  let arrived = false;
  /** 문서가 바뀐 뒤 도착한 면의 실제 모습 */
  const destFace = () => (arrived ? wrapPage(spreadSnapshot()) : onSpread() ? readingFace() : pageFace());

  // 앞으로: 왼쪽엔 지금 면의 왼쪽 절반, 오른쪽 밑엔 도착할 면의 오른쪽 절반
  // 뒤로:   오른쪽엔 지금 면의 오른쪽 절반, 왼쪽 밑엔 도착할 면의 왼쪽 절반
  const keep = o.warm?.keep ?? makeBase(forward ? 'l' : 'r', halfOf(face(0), forward ? 'l' : 'r'), tx.base);
  keep.style.zIndex = String(tx.base);
  const under = makeBase(forward ? 'r' : 'l', halfOf(greekFace(toKind), forward ? 'r' : 'l'), tx.base);
  if (!o.warm) tx.box.append(keep);
  tx.box.append(under);

  const leaves: HTMLElement[] = [];
  for (let i = 0; i < n; i++) {
    if (i === 0 && o.warm) {
      leaves.push(o.warm.leaf);
      continue;
    }
    // 앞으로: i번째 장 = (면 i의 오른쪽 | 면 i+1의 왼쪽), 뒤로: (면 i+1의 오른쪽 | 면 i의 왼쪽)
    const l = forward ? makeLeaf(() => face(i), () => face(i + 1)) : makeLeaf(() => face(i + 1), () => face(i));
    leaves.push(l);
    tx.box.append(l);
  }
  const last = leaves[n - 1];

  return () => {
    tx.box.style.opacity = '';
    turning++;
    let lastReal = false;
    const landed = leaves.map((l, i) => animateLeaf(l, forward ? 0 : -180, forward ? -180 : 0, i * STAG, zFor(tx, i, forward)));
    let cleaned = false;
    tx.cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      // 종이에 그린 면과 실제 면은 같지만, 기울어진 층과 평평한 면은 글자 가장자리 그림이 아주 조금 달라
      // 바로 걷지 않고 짧게 겹쳐 사라지게 함
      fade(tx.box, 1, 0, lastReal ? 120 : 180).then(() => {
        tx.box.remove();
        turning = Math.max(0, turning - 1);
      });
    };
    Promise.all(landed).then(() => {
      tx.landed = true;
      if (tx.aborted) return tx.cleanup!();
      whenSwapped(tx, () => {
        if (arrived) spreadZoomIn();
        tx.cleanup!();
      });
    });

    // 문서가 바뀌면: 밑에 깔린 '빼곡한 면'을 걷어 실제 면이 드러나게 하고, 마지막 장의 도착 쪽 면도 실제 모습으로
    whenSwapped(tx, () => {
      // 넓은 화면: 지면(개관)을 깔고 내려앉은 뒤 확대 / 좁은 화면: 지면 없이 바로 읽기
      if (toKind === 'inner') {
        if (wide()) arrived = arrive();
        else spreadReadNow();
      }
      else {
        // 넘겨서 드러난 표지는 이미 인쇄된 상태 — 카드가 비었다가 놓이는 등장 모션을 건너뜀
        document.querySelector('.desk .book')?.classList.add('settled');
        // 화면 맞춤(덜기·줄이기)을 먼저 끝내야 종이에 그린 면과 실제 면이 같음 (page-load 때 다시 돌아도 결과는 같음)
        fitCover(true);
      }
      under.remove();
      const a = angleOf(last);
      // 도착 쪽 면이 아직 거의 보이지 않을 때만 바꿈 (보이는 중에 바뀌어 튀지 않게)
      if (forward ? a > -60 : a < -120) {
        setFace(last, forward ? 'back' : 'front', destFace);
        lastReal = true;
      }
    });
  };
}

export function turnAfterSwap() {
  readOrder();
  const here = norm(location.pathname);
  const i = pending.findIndex((t) => t.path === here);
  if (i < 0) {
    if (pending.length === 0) logical = here;
    return;
  }
  // 이번 문서보다 먼저 시작했는데 끝내 바뀌지 못한 이동(중간에 취소됨)은 깔아 둔 면만 걷음
  pending.splice(0, i).forEach((old) => {
    old.aborted = true;
    old.box.querySelectorAll('.pt-base').forEach((n) => n.remove());
    // 이미 내려앉았으면 지금 걷고, 아니면 내려앉는 대로 걷음
    if (old.landed) old.cleanup?.();
  });
  const tx = pending.shift()!;
  tx.swapped = true;
  tx.onSwap.splice(0).forEach((f) => f());
}

/* ------------------------------------------------------------------ 가장자리 누르기·끌기, 키보드 (표지에서) */
/** 이웃한 표지 (사이에 낀 속지는 건너뜀 — 넘기는 장수에는 들어감) */
const neighbour = (dir: 1 | -1) => {
  for (let i = indexOf(logical) + dir; i >= 0 && i < order.length; i += dir) if (order[i].k === 'cover') return order[i];
  return undefined;
};
const go = (dir: 1 | -1) => {
  const href = neighbour(dir)?.h[0];
  if (href) navigate(href);
};

let press: { dir: 1 | -1 } | null = null;
let swallowClick = false;
const INTERACTIVE = 'a, button, input, textarea, select, label, summary, iframe, [role="button"], .slide-deck';

function zoneAt(x: number): 1 | -1 | 0 {
  if (x >= W() - EDGE) return 1;
  if (x <= EDGE) return -1;
  return 0;
}
const canFlip = () => wide() && !onSpread() && !!document.querySelector('.desk .sheet');

// 가장자리에서 누르면(끌어도) 손을 떼는 순간 같은 모양으로 한 장 넘김
addEventListener(
  'pointerdown',
  (e) => {
    if (e.button !== 0 || !canFlip()) return;
    readOrder();
    const t = e.target as Element | null;
    if (t?.closest?.(INTERACTIVE) || t?.closest?.('.pt-layer')) return;
    const dir = zoneAt(e.clientX);
    if (!dir || !neighbour(dir)) return;
    press = { dir };
    e.preventDefault();
  },
  true
);

addEventListener(
  'pointermove',
  (e) => {
    if (press) return;
    // 넘길 수 있는 쪽에 있으면 커서로 방향 표시
    const z = canFlip() && e.pointerType === 'mouse' ? zoneAt(e.clientX) : 0;
    const zone = z && neighbour(z) ? (z > 0 ? 'next' : 'prev') : '';
    if ((document.documentElement.dataset.flipZone ?? '') !== zone) {
      if (zone) document.documentElement.dataset.flipZone = zone;
      else delete document.documentElement.dataset.flipZone;
    }
  },
  { capture: true, passive: true }
);

addEventListener(
  'pointerup',
  () => {
    const p = press;
    press = null;
    if (!p) return;
    swallowClick = true;
    setTimeout(() => (swallowClick = false), 0);
    go(p.dir);
  },
  true
);
addEventListener('pointercancel', () => (press = null), true);

addEventListener(
  'click',
  (e) => {
    if (!swallowClick) return;
    e.preventDefault();
    e.stopPropagation();
  },
  true
);

addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (onSpread()) return; // 속지에서는 ←/→가 같은 지면의 이웃 기사로 (src/lib/spread.ts)
  const t = e.target as HTMLElement | null;
  if (t?.closest?.('input, textarea, select, [contenteditable="true"], .slide-deck') || document.fullscreenElement) return;
  readOrder();
  if (!neighbour(e.key === 'ArrowRight' ? 1 : -1)) return;
  e.preventDefault();
  go(e.key === 'ArrowRight' ? 1 : -1);
});

/* ------------------------------------------------------------------ ↓/↑ 하나로 신문 전체를 읽어 감
 * ↓: 화면 높이의 4/5씩 내려 읽고, 끝에 닿은 뒤 한 번 더 누르면
 *    같은 지면의 다음 기사로 → 지면의 마지막 기사면 신문의 다음 면으로(다음 지면 · 다음 표지).
 *    표지에서는 그 면의 첫 지면으로(1면 → 2면 → 2-A …). 마지막 면 끝에서는 멈춤.
 * ↑: 거꾸로. 맨 위에서 한 번 더 누르면 이전 기사 → 이전 면.
 * (←/→는 그대로: 표지끼리 · 같은 지면의 기사끼리 옆으로) */
const READ_STEP = 0.8;
addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const t = e.target as HTMLElement | null;
  if (t?.closest?.('input, textarea, select, [contenteditable="true"], .slide-deck, iframe') || document.fullscreenElement) return;
  e.preventDefault();
  // 넘기는 중이면 무시 — 누르고 있어도 한 면씩, 막 붙고 있는 화면 부품을 곧바로 다시 갈아엎지 않게
  if (pending.length || turning) return;
  const dir = e.key === 'ArrowDown' ? 1 : -1;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const y = window.scrollY;
  // 아직 끝이 아니면 4/5 화면씩 스크롤
  if (dir > 0 ? y < max - 2 : y > 2) {
    window.scrollBy({ top: dir * Math.round(window.innerHeight * READ_STEP), behavior: motionOK() ? 'smooth' : 'auto' });
    return;
  }
  // 끝에 닿음: 같은 지면의 이웃 기사 → 없으면 신문의 이웃 면
  const st = onSpread() ? spreadReadState() : null;
  if (st) {
    if (st.mode !== 'reading') return;
    const j = st.cur + dir;
    if (j >= 0 && j < st.count) {
      spreadPan(j);
      return;
    }
  }
  readOrder();
  const next = order[indexOf(logical) + dir];
  // 거꾸로 읽을 때는 이전 지면의 마지막 기사로
  if (next) navigate(dir > 0 ? next.h[0] : next.h[next.h.length - 1]);
});

/* ------------------------------------------------------------------ 이웃한 면을 미리 받아 둠 (넘기자마자 바뀌도록) */
function prefetchNeighbours() {
  readOrder();
  const i = indexOf(location.pathname);
  if (i < 0) return;
  const cover = [...order.slice(0, i + 1)].reverse().find((o) => o.k === 'cover');
  const prevCover = neighbour(-1);
  const nextCover = neighbour(1);
  [order[i - 1]?.h[0], order[i + 1]?.h[0], cover?.h[0], prevCover?.h[0], nextCover?.h[0]].forEach((h) => h && prefetch(h, { ignoreSlowConnection: true }));
}
document.addEventListener('astro:page-load', () => {
  if (pending.length === 0) logical = norm(location.pathname);
  delete document.documentElement.dataset.flipZone;
  prefetchNeighbours();
  schedulePrepare(300);
});
document.fonts?.ready.then(() => schedulePrepare(300));
addEventListener('resize', () => schedulePrepare(400));
// 미리 만든 종이가 지금 모습과 달라지면 다시 만듦: 스크롤(표지가 길어 스크롤되는 화면) · 주간/야간 전환
addEventListener('scroll', () => warm && schedulePrepare(250), { passive: true });
new MutationObserver(() => schedulePrepare(500)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
