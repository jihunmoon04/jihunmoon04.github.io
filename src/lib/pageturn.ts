/**
 * 면 이동 오케스트레이터 — 신문의 모든 면 이동을 같은 넘김으로. 그리기는 종이 캔버스(src/lib/paper-canvas.ts)가 맡습니다.
 *
 * - 넘어가는 장수 = 면 순서(1면 → 2면 → 2-A … → 3면 …)에서의 거리 (이웃한 면은 한 장, 최대 3장)
 * - 표지 → 속지(넓은 화면): 지금 표지의 실루엣이 겹쳐 나타나며 넘어가고, 펼친 지면이 내려앉으면 고른 기사 상자로 확대 —
 *   끝에 캔버스가 걷히며 밑의 실제 기사가 초점 맞듯 드러남
 *   속지 → 표지(넓은 화면): 확대된 지면이 나타나 물러나는 동안(그때까지 문서 교체를 미룸) → 바로 넘김 → 걷힘
 *   좁은 화면: 지면 개관 없이 한 단 판면으로 넘기고 걷힘
 * - 문서가 바뀌어도 밑에 깔린 실제 면은 건드리지 않음(복제·교체 0회): 표지는 맞춤만 끝내고, 속지는 src/lib/spread.ts가 준비
 * - 같은 지면의 이웃 기사끼리는 넘기지 않음 — 방향만 적어 두면 새 기사가 그쪽에서 미끄러져 들어옴
 * - 넘기는 도중에 또 넘기면 앞의 연출은 그 자리에서 끝나고 새 연출이 시작됨 (세대 번호)
 * - 표지 양옆 가장자리를 누르거나(끌어도 같음) ←/→ 키를 누르면 이웃한 표지로 — 넘어가는 모양은 늘 같음
 */
import { navigate } from 'astro:transitions/client';
import { prefetch } from 'astro:prefetch';
import { fitCover } from '@/lib/fit';
import { commentsRecentlyResized } from '@/lib/comments';
import { rememberEntry, setPendingSlide, spreadReadState } from '@/lib/spread';
import * as P from '@/lib/paper-canvas';

type Kind = 'cover' | 'inner';
/** 면 하나: 주소들 · 종류 · 면 번호 · 이름 · (속지) 기사 제목들 */
type Page = { h: string[]; k: Kind; n: string; t: string; a?: string[] };

const EDGE = 48; // 표지 양옆 가장자리 띠(px)
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => matchMedia('(min-width: 720px)').matches;

/* ------------------------------------------------------------------ 면 순서 */
let order: Page[] = [];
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

/** 면 i의 그림. 속지는 넓은 화면이면 펼친 지면(art번째 기사 상자에 제목), 좁으면 한 단 판면 */
function faceOf(i: number, W: number, H: number, wideNow: boolean, art: number, live = false) {
  const o = order[i];
  if (o.k === 'cover') return live ? P.renderCoverLive(W, H) : P.renderCoverGreek(W, H, o.n, o.t);
  const title = o.a?.[art];
  if (!wideNow) return P.renderReadingGreek(W, H, o.n, title ?? o.t);
  return P.renderSpreadGreek(W, H, { no: o.n, title: o.t, count: o.h.length, targetIdx: art, targetTitle: title });
}
const boxOf = (i: number, art: number, W: number, H: number) => P.slotsFor(order[i].h.length, W / 2, H).boxes[art];

/* ------------------------------------------------------------------ 한 번의 이동 */
type Tx = { path: string; swapped: boolean; effect?: () => void; wait: (() => void)[] };
/** 아직 문서가 바뀌지 않은 이동 */
const pending: Tx[] = [];
const swapped = (tx: Tx) => (tx.swapped ? Promise.resolve() : new Promise<void>((res) => tx.wait.push(res)));

export function turnBeforePreparation(e: any) {
  readOrder();
  const traverse = e.navigationType === 'traverse';
  const to = norm(e.to.pathname);
  const from = logical;
  const fi = indexOf(from);
  const ti = indexOf(to);
  const domIsFrom = pending.length === 0 && norm(location.pathname) === from;
  logical = to;
  // 속지의 '돌아가기'가 들어온 표지를 가리키도록
  if (fi >= 0 && ti >= 0 && order[fi].k === 'cover' && order[ti].k === 'inner') rememberEntry(order[fi].h[0], to);
  // 같은 지면의 이웃 기사: 넘기지 않고 옆으로 (새 기사가 뜨면 src/lib/spread.ts가 그 방향에서 미끄러뜨림)
  if (fi >= 0 && fi === ti) {
    const h = order[fi].h;
    setPendingSlide(motionOK() ? h.indexOf(to) - h.indexOf(from) : 0);
    P.cancel();
    return;
  }
  setPendingSlide(0);
  if (fi < 0 || ti < 0 || !motionOK()) {
    P.cancel();
    return;
  }
  // 면 그림을 먼저(지금 표지의 덩어리 자리를 읽는 동안 캔버스는 아직 그대로) 그리고 나서 캔버스를 띄움
  const { W, H } = P.measure();
  const wideNow = wide();
  const forward = ti > fi;
  const n = Math.min(P.MAX_LEAVES, Math.abs(ti - fi));
  const fromArt = Math.max(0, order[fi].h.indexOf(from));
  const toArt = Math.max(0, order[ti].h.indexOf(to));
  const fromInner = order[fi].k === 'inner';
  const toInner = order[ti].k === 'inner';
  // 면 0 = 지금 면, n = 도착할 면, 그 사이 = 지나가는 면
  const faces = [P.face(faceOf(fi, W, H, wideNow, fromArt, domIsFrom))];
  for (let k = 1; k < n; k++) faces.push(P.face(faceOf(fi + (forward ? k : -k), W, H, wideNow, -1)));
  const dest = P.face(faceOf(ti, W, H, wideNow, toArt));
  faces.push(dest);
  const run = P.begin();

  const tx: Tx = { path: to, swapped: false, wait: [] };
  // 문서가 바뀌면: 도착한 표지는 맞춤을 끝내고(등장 모션 없이) 캔버스의 도착 면을 실제 실루엣으로 겹쳐 바꿈.
  // 도착한 속지는 아무것도 하지 않음 — src/lib/spread.ts가 밑에서 조용히 준비
  if (!toInner) {
    tx.effect = () => {
      document.querySelector('.desk .book')?.classList.add('settled');
      fitCover(true);
      if (P.alive(run)) P.replaceFace(dest, P.renderCoverLive(W, H));
    };
  }
  pending.push(tx);

  // 속지에서 떠남(넓은 화면): 스크롤 자리와 상관없이 확대된 지면이 겹쳐 나타난 뒤(80ms) 물러남(320ms) — 그동안 문서 교체를 미룸
  const out =
    fromInner && wideNow && domIsFrom && onSpread()
      ? P.zoom(run, {
          face: faces[0],
          from: P.camBlock(boxOf(fi, fromArt, W, H), W, H),
          to: P.camArrive(W, H),
          dur: P.ZOOM_OUT,
          hold: P.FADE_ZOOM,
          fadeIn: P.FADE_ZOOM,
          ease: P.easeZoomOut,
        })
      : null;
  if (out) {
    const load = e.loader;
    e.loader = async () => {
      await Promise.all([load(), out]);
    };
  }
  (async () => {
    if (out && !(await out)) return;
    const leaf = !wideNow ? P.LEAF_NARROW : fromInner && !toInner ? P.LEAF_BACK : P.LEAF;
    if (!(await P.turn(run, { forward, faces, leaf, fadeIn: out ? 0 : P.FADE_COVER }))) return;
    await swapped(tx);
    if (!P.alive(run)) return;
    if (toInner && wideNow && !traverse) {
      const box = boxOf(ti, toArt, W, H);
      await P.zoom(run, {
        face: dest,
        from: P.camArrive(W, H),
        to: P.camBlock(box, W, H),
        dur: P.ZOOM_IN,
        hold: P.HOLD,
        ease: P.easeZoomIn,
        mark: box,
        fadeOut: P.FOCUS,
        skippable: true,
      });
    } else await P.fade(run, 0, P.LAND_FADE);
    P.end(run);
  })();
}

/** 문서가 바뀜: 이번 문서의 이동만 마무리하고, 그보다 먼저 시작해 끝내 바뀌지 못한 이동은 그냥 풀어 줌 */
export function turnAfterSwap() {
  const here = norm(location.pathname);
  const all = pending.splice(0);
  logical = here;
  const hit = [...all].reverse().find((t) => t.path === here);
  hit?.effect?.();
  all.forEach((t) => { t.swapped = true; t.wait.splice(0).forEach((f) => f()); });
}

/* ------------------------------------------------------------------ 가장자리 누르기·끌기, 키보드 (표지에서) */
/** 이웃한 표지 (사이에 낀 속지는 건너뜀 — 넘기는 장수에는 들어감) */
const neighbour = (dir: 1 | -1) => {
  const cur = indexOf(logical);
  if (cur < 0) return undefined;
  for (let i = cur + dir; i >= 0 && i < order.length; i += dir) if (order[i].k === 'cover') return order[i];
  return undefined;
};
const go = (dir: 1 | -1) => {
  const href = neighbour(dir)?.h[0];
  if (href) navigate(href);
};

let press: { dir: 1 | -1 } | null = null;
let swallowClick = false;
const INTERACTIVE = 'a, button, input, textarea, select, label, summary, iframe, [role="button"], .slide-deck';
const zoneAt = (x: number): 1 | -1 | 0 => (x >= document.documentElement.clientWidth - EDGE ? 1 : x <= EDGE ? -1 : 0);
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

function canScrollAxis(t: EventTarget | null, axis: 'x' | 'y') {
  let el = t instanceof Element ? t : (t as Node | null)?.parentElement ?? null;
  while (el && el !== document.body && el !== document.documentElement) {
    const st = getComputedStyle(el);
    if (axis === 'x') {
      if (el.scrollWidth > el.clientWidth + 1 && (st.overflowX === 'auto' || st.overflowX === 'scroll')) return true;
    } else {
      if (el.scrollHeight > el.clientHeight + 1 && (st.overflowY === 'auto' || st.overflowY === 'scroll')) return true;
    }
    el = el.parentElement;
  }
  return false;
}

addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (onSpread()) return; // 속지에서는 ←/→가 같은 지면의 이웃 기사로 (src/lib/spread.ts)
  const t = e.target as HTMLElement | null;
  if (t?.closest?.('input, textarea, select, [contenteditable="true"], .slide-deck, iframe') || document.fullscreenElement) return;
  if (canScrollAxis(e.target, 'x')) return;
  readOrder();
  if (!neighbour(e.key === 'ArrowRight' ? 1 : -1)) return;
  e.preventDefault();
  go(e.key === 'ArrowRight' ? 1 : -1);
});

/* ------------------------------------------------------------------ ↓/↑ 하나로 신문 전체를 읽어 감
 * ↓: 화면 높이의 4/5씩 내려 읽고, 끝에 닿은 뒤 한 번 더 누르면
 *    같은 지면의 다음 기사로 → 지면의 마지막 기사면 신문의 다음 면으로(다음 지면 · 다음 표지).
 *    표지에서는 그 면의 첫 지면으로(1면 → 2면 → 2-A …). 마지막 면 끝에서는 멈춤.
 * ↑: 거꾸로. 맨 위에서 한 번 더 누르면 이전 기사 → 이전 면(이전 지면의 마지막 기사).
 * (←/→는 그대로: 표지끼리 · 같은 지면의 기사끼리 옆으로) */
const READ_STEP = 0.8;
let lastEdgeAt = 0;
let lastMax = -1;
addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const t = e.target as HTMLElement | null;
  if (t?.closest?.('input, textarea, select, [contenteditable="true"], .slide-deck, iframe') || document.fullscreenElement) return;
  if (canScrollAxis(e.target, 'y')) return;
  e.preventDefault();
  // 넘기는 중이면 무시 — 누르고 있어도 한 면씩
  if (pending.length || P.busy()) return;
  const dir = e.key === 'ArrowDown' ? 1 : -1;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const y = window.scrollY;
  // 아직 끝이 아니면 4/5 화면씩 스크롤
  if (dir > 0 ? y < max - 2 : y > 2) {
    lastEdgeAt = 0;
    lastMax = max;
    window.scrollBy({ top: dir * Math.round(window.innerHeight * READ_STEP), behavior: motionOK() ? 'smooth' : 'auto' });
    return;
  }
  // 끝에 닿음: 연타·코멘트 지연 로드 직후의 높이 변동에는 즉시 넘어가지 않음
  if (e.repeat) return;
  const now = performance.now();
  if (commentsRecentlyResized(450)) {
    lastEdgeAt = now;
    lastMax = max;
    return;
  }
  if (max !== lastMax) {
    lastMax = max;
    lastEdgeAt = now;
    return;
  }
  if (!lastEdgeAt || now - lastEdgeAt < 350) {
    if (!lastEdgeAt) lastEdgeAt = now;
    return;
  }
  lastEdgeAt = 0;
  lastMax = -1;
  // 같은 지면의 이웃 기사 → 없으면 신문의 이웃 면
  const st = onSpread() ? spreadReadState() : null;
  const href = st && (dir > 0 ? st.nextHref : st.prevHref);
  if (href) {
    setPendingSlide(dir);
    navigate(href);
    return;
  }
  readOrder();
  const cur = indexOf(logical);
  if (cur < 0) return;
  const next = order[cur + dir];
  if (next) navigate(dir > 0 ? next.h[0] : next.h[next.h.length - 1]);
});

/* ------------------------------------------------------------------ 이웃한 면을 미리 받아 둠 (넘기자마자 바뀌도록) */
function prefetchNeighbours() {
  readOrder();
  const i = indexOf(location.pathname);
  if (i < 0) return;
  const cover = [...order.slice(0, i + 1)].reverse().find((o) => o.k === 'cover');
  [order[i - 1]?.h[0], order[i + 1]?.h[0], cover?.h[0], neighbour(-1)?.h[0], neighbour(1)?.h[0]].forEach((h) => h && prefetch(h, { ignoreSlowConnection: true }));
}
document.addEventListener('astro:page-load', () => {
  lastEdgeAt = 0;
  lastMax = -1;
  if (pending.length === 0) logical = norm(location.pathname);
  delete document.documentElement.dataset.flipZone;
  prefetchNeighbours();
});
