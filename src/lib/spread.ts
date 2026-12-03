/**
 * 속지(펼친 지면) — 기사 한 편 읽기 · 같은 지면의 이웃 기사로 옆 이동 · 양옆 세로 제목.
 *
 * - 주소마다 그 기사 한 편만 실려 옴(src/components/Spread.astro). 같은 지면의 기사 목록은 .sp-articles(JSON)에 제목·주소만
 * - 가운데 단(--C)에 기사, 왼쪽 여백엔 오늘의 지면 카드, 오른쪽 여백엔 같은 지면의 기사 제목이 세로로 —
 *   지금 기사는 뚜렷하게, 멀수록 흐리게. 폰에선 왼쪽엔 이전 기사, 오른쪽엔 이후 기사
 * - 이웃 기사로: 세로 제목 · 여백 · 아래 이전/다음 · ←/→ → 옮겨 갈 방향을 적어 두고(setPendingSlide) 라우터로 이동,
 *   새 기사가 뜨면 그 방향에서 한 번 미끄러져 들어옴(합성 단계의 짧은 이동 하나)
 * - 지면 개관 · 확대/축소는 종이 캔버스(src/lib/paper-canvas.ts)가 그림. 확대해 들어오는 중에 누르거나(휠·키) 하면 바로 끝냄
 */
import { navigate } from 'astro:transitions/client';
import { prefetch } from 'astro:prefetch';
import { ro } from '@/lib/site';
import { isZooming, readingCol, skipZoom } from '@/lib/paper-canvas';

type Art = { i: number; href: string; title: string };
interface State {
  root: HTMLElement;
  arts: Art[];
  cur: number;
  /** 세로 제목: 오른쪽 여백(넓은 화면에선 이것 하나) · 왼쪽 여백(폰에서 이전 기사) */
  peek: HTMLElement | null;
  peekL: HTMLElement | null;
  index: HTMLElement | null;
  W: number;
  H: number;
  pw: number;
}
let S: State | null = null;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

/* ================================================================ 옆 이동 */
/** 다음 문서에서 기사가 들어올 방향 (+1: 오른쪽에서 · -1: 왼쪽에서 · 0: 없음) */
let pendingSlideDir: -1 | 0 | 1 = 0;
export function setPendingSlide(dir: number) {
  pendingSlideDir = dir > 0 ? 1 : dir < 0 ? -1 : 0;
}
/** 같은 지면의 j번째 기사로 */
function go(j: number) {
  const s = S;
  const a = s?.arts[j];
  if (!s || !a || j === s.cur) return;
  setPendingSlide(j - s.cur);
  navigate(a.href);
}
function glide() {
  const d = pendingSlideDir;
  pendingSlideDir = 0;
  const art = S?.root.querySelector<HTMLElement>('.sp-art');
  if (!d || !art || !motionOK()) return;
  art.animate([{ transform: `translateX(${d * 48}px)`, opacity: 0.2 }, { transform: 'translateX(0)', opacity: 1 }], {
    duration: 240,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  });
}

/* ================================================================ 준비 */
export function initSpread() {
  const root = document.querySelector<HTMLElement>('[data-spread]');
  // 서랍을 연 채 다른 문서로 갔으면(뒤로 가기 등) 스크롤 잠금을 풂 — 새 지면의 서랍은 닫힌 채로 시작
  if (S?.root !== root) document.documentElement.classList.remove('ix-lock');
  if (!root) {
    S = null;
    return;
  }
  // 문서가 바뀐 직후(after-swap)와 page-load에서 모두 부름 — 이미 준비한 지면이면 그대로
  if (S?.root === root) return;
  let arts: Art[] = [];
  try {
    arts = JSON.parse(root.querySelector('.sp-articles')?.textContent || '[]');
  } catch {
    arts = [];
  }
  const here = arts.findIndex((a) => a.href === norm(location.pathname));
  S = {
    root,
    arts,
    cur: here >= 0 ? here : clamp(Number(root.dataset.current) || 0, 0, Math.max(0, arts.length - 1)),
    peek: root.querySelector('.sp-peek.r'),
    peekL: root.querySelector('.sp-peek.l'),
    index: root.querySelector('.sp-index'),
    W: 0,
    H: 0,
    pw: 0,
  };
  root.classList.add('is-live');
  backToEntry(root);
  layout();
  mountMedia(root);
  glide();
  // 옆 기사를 미리 받아 둠 — 옮겨 가자마자 바뀌도록
  [arts[S.cur - 1], arts[S.cur + 1]].forEach((a) => a && prefetch(a.href, { ignoreSlowConnection: true }));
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
  let covers: { h: string; no: number; label: string }[] = [];
  try {
    covers = JSON.parse(root.dataset.covers || '[]');
  } catch {
    covers = [];
  }
  const hrefs = S?.arts.map((a) => a.href) ?? [];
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

/** 오늘의 지면 카드(왼쪽 여백): 여백이 넉넉하고 화면이 충분히 높을 때만 */
const IX_MIN_W = 210;
const IX_MIN_H = 620;
function layout() {
  const s = S!;
  // 화면 고정 요소가 쓰는 폭 = 지면 폭 (속지는 스크롤바를 숨김)
  s.W = s.root.clientWidth || document.documentElement.clientWidth;
  s.H = window.innerHeight;
  const { C, pw } = readingCol(s.W);
  s.pw = pw;
  s.root.style.setProperty('--C', `${C}px`);
  s.root.style.setProperty('--pw', `${pw}px`);
  const docked = !!s.index && pw >= IX_MIN_W && s.H >= IX_MIN_H;
  s.root.classList.toggle('has-index', docked);
  // 여백에 카드가 붙어 있으면 상단 'N면'은 그냥 글자, 아니면 서랍을 여는 단추
  const toggle = s.root.querySelector<HTMLButtonElement>('[data-index-toggle]');
  if (toggle) toggle.disabled = docked || !s.index;
  if (docked) setIndexOpen(false);
  peekState();
  [s.peek, s.peekL, s.index].forEach((p) => p?.classList.add('on'));
}

/** 좁은 화면의 오늘의 지면 서랍 — 상단 'N면' 단추로 열고, ✕ · 바깥 · Esc로 닫음. 열린 동안 본문은 스크롤하지 않음 */
const indexOpen = () => !!S?.root.classList.contains('ix-open');
function setIndexOpen(open: boolean, focus = false) {
  const s = S;
  if (!s || indexOpen() === open) return;
  s.root.classList.toggle('ix-open', open);
  document.documentElement.classList.toggle('ix-lock', open);
  const toggle = s.root.querySelector<HTMLButtonElement>('[data-index-toggle]');
  toggle?.setAttribute('aria-expanded', String(open));
  if (open) {
    // 지금 읽는 지면이 보이게 서랍 안을 스크롤
    s.index?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'center' });
    s.index?.querySelector<HTMLElement>('[data-index-close]')?.focus({ preventScroll: true });
  } else if (focus) {
    toggle?.focus({ preventScroll: true });
  }
}

/**
 * 같은 지면의 기사 제목(세로) — 지금 기사는 뚜렷하게, 멀어질수록 흐리게.
 * - 넓은 화면: 오른쪽 여백 하나에 기사 순서대로, 기사 쪽부터 촘촘히. 기사가 들어갈 자리보다 많으면
 *   지금 기사를 가운데 둔 만큼만 실음(양 끝에 닿으면 끝에 붙임)
 * - 폰: 왼쪽 여백엔 이전 기사, 오른쪽 여백엔 이후 기사 (기사 쪽에 가까운 것부터)
 */
const FADE = [0.62, 0.4, 0.26, 0.16, 0.1, 0.06, 0.045, 0.035];
const MAX_SLOTS = 9;
function peekState() {
  const s = S!;
  const i = s.cur;
  const n = s.arts.length;
  const split = s.W < 640;
  s.root.classList.toggle('is-split', split);
  // 제목 하나가 차지하는 폭(글자 폭 + 간격) — 넓은 화면은 촘촘히 붙임 (global.css .sp-peek.r)
  const slot = split ? 26 : 36;
  const pad = split ? 12 : Math.min(28, Math.max(12, s.W * 0.02));
  const room = Math.max(1, Math.floor((s.pw - 8 - pad) / slot));
  const title = (j: number) => {
    const a = s.arts[j];
    const d = Math.abs(j - i);
    const span = document.createElement('span');
    span.textContent = a.title;
    if (d === 0) {
      const el = document.createElement('span');
      el.className = 'ttl is-cur';
      el.setAttribute('aria-current', 'true');
      el.append(span);
      return el;
    }
    const link = document.createElement('a');
    link.className = 'ttl';
    link.href = a.href;
    link.dataset.go = String(j);
    link.setAttribute('aria-label', `${j < i ? '이전 기사' : '다음 기사'}: ${a.title}`);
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
    const start = clamp(i - Math.floor((cols - 1) / 2), 0, Math.max(0, n - cols));
    right = range(start, start + cols - 1);
  }
  const fill = (p: HTMLElement | null, js: number[]) => {
    if (!p) return;
    p.replaceChildren(...js.map(title));
    p.classList.toggle('none', js.length === 0);
    p.hidden = js.length === 0;
  };
  fill(s.peekL, left);
  fill(s.peek, right);
}

/* ================================================================ 도판 */
/** 원본 발표자료·본문 그림(iframe)은 화면에 실린 기사에서만 실행 */
function mountMedia(root: HTMLElement) {
  root.querySelectorAll<HTMLIFrameElement>('.sp-art iframe[data-src]').forEach((f) => {
    const frame = f.closest<HTMLElement>('.slide-plate-frame, .viz-frame');
    if (f.getAttribute('src') !== f.dataset.src) {
      if (frame?.classList.contains('viz-frame')) wireViz(f, frame);
      f.src = f.dataset.src!;
    }
    frame?.classList.add('is-live');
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

/* ================================================================ 넘김 엔진이 부르는 것 */
/** ↓/↑ 읽기 키(src/lib/pageturn.ts)가 쓰는 지금 상태: 몇 번째 기사인지, 몇 편인지, 이웃 기사 주소 */
export function spreadReadState() {
  const s = S;
  if (!s || !s.root.isConnected) return null;
  return { cur: s.cur, count: s.arts.length, prevHref: s.arts[s.cur - 1]?.href, nextHref: s.arts[s.cur + 1]?.href };
}

/* ================================================================ 입력 */
const typing = (t: EventTarget | null) =>
  !!(t as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"], .slide-deck, iframe');

// 캡처 단계: 라우터(ClientRouter)가 링크를 문서 이동으로 가로채기 전에 처리
document.addEventListener(
  'click',
  (e) => {
    const s = S;
    if (!s || !s.root.isConnected || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const t = e.target as Element | null;
    // 오늘의 지면 서랍: 'N면' 단추로 열고 닫기 · ✕나 바깥(어두운 막)을 누르면 닫기 · 안의 링크를 누르면 닫고 그 면으로 넘김
    if (t?.closest?.('[data-index-toggle]')) {
      e.preventDefault();
      setIndexOpen(!indexOpen());
      return;
    }
    if (indexOpen()) {
      if (t?.closest?.('[data-index-close]') || t === s.index) {
        e.preventDefault();
        setIndexOpen(false, true);
        return;
      }
      if (t?.closest?.('.sp-index a')) setIndexOpen(false);
    }
    const link = t?.closest?.<HTMLElement>('[data-go]');
    if (link && s.root.contains(link)) {
      e.preventDefault();
      go(Number(link.dataset.go));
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
        go(s.cur + dir);
      }
    }
  },
  true
);

// 확대해 들어오는 중이면 누르기·휠·키 한 번에 바로 끝냄 — 캔버스는 누를 수 없으므로 누른 것은 밑의 실제 기사로 그대로 감
addEventListener('pointerdown', () => isZooming() && skipZoom(), true);
addEventListener('wheel', () => isZooming() && skipZoom(), { passive: true });

function canScrollX(t: EventTarget | null) {
  let el = t instanceof Element ? t : (t as Node | null)?.parentElement ?? null;
  while (el && el !== document.body && el !== document.documentElement) {
    const st = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 1 && (st.overflowX === 'auto' || st.overflowX === 'scroll')) return true;
    el = el.parentElement;
  }
  return false;
}

// 서랍이 열린 동안: Esc는 서랍만 닫고, 화살표·쪽 넘김 키는 신문 넘김(src/lib/pageturn.ts)으로 가지 않게 여기서 멈춤
// (서랍 안의 목록은 브라우저 기본 스크롤로 움직임)
const PAGE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
document.addEventListener(
  'keydown',
  (e) => {
    if (!indexOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setIndexOpen(false, true);
    } else if (e.key === 'Tab') {
      // 서랍 밖으로 초점이 새지 않게 처음 ↔ 끝을 이어 줌
      const items = [...(S?.index?.querySelectorAll<HTMLElement>('a, button') ?? [])];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    } else if (PAGE_KEYS.has(e.key)) {
      e.stopPropagation();
    }
  },
  true
);

addEventListener('keydown', (e) => {
  if (isZooming()) {
    skipZoom();
    return;
  }
  const s = S;
  if (!s || !s.root.isConnected || e.defaultPrevented || e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
  if (typing(e.target) || document.fullscreenElement) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    if (canScrollX(e.target)) return;
    const j = s.cur + (e.key === 'ArrowRight' ? 1 : -1);
    if (j < 0 || j >= s.arts.length) return;
    e.preventDefault();
    go(j);
  } else if (e.key === 'Escape' && s.root.dataset.cover) {
    navigate(s.root.dataset.cover);
  }
});

// 문서가 바뀐 직후 바로 준비 — 세로 제목이 한 프레임 비었다가 채워지지 않게 (page-load에서도 한 번 더 부름)
document.addEventListener('astro:after-swap', initSpread);

let rz = 0;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = window.setTimeout(() => {
    if (S?.root.isConnected) layout();
  }, 150);
});
