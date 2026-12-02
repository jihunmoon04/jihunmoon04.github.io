/**
 * 주간판(밝게) ↔ 야간판(어둡게) 전환 — 누른 자리에서 잉크가 번지듯 화면이 바뀜.
 * 1면 날씨 칸 · 내부 면 제호 옆 작은 표시(ThemeToggle.astro) · 속지 상단 단추가 모두 [data-theme-flip]으로 이 연출을 부름.
 * React 없이 문서에 클릭 하나만 걸어 두고(initTheme), 해·달이 도는 횟수 · 눌림 상태 · 안내 문구를 맞춥니다.
 */
export type Theme = 'paper' | 'night';

export const readTheme = (): Theme => (document.documentElement.dataset.theme === 'night' ? 'night' : 'paper');

/** 브라우저 기본 화면 전환 — 라우터에는 숨겨 두었으므로(BaseLayout) 보관해 둔 원래 함수를 씀 */
export function startVT(update: () => void): ViewTransition | null {
  const vt = (window as unknown as { __vt?: (cb: () => void) => ViewTransition }).__vt;
  return vt ? vt(update) : document.startViewTransition ? document.startViewTransition(update) : null;
}
const hasVT = () => !!(window as unknown as { __vt?: unknown }).__vt || !!document.startViewTransition;

const COPY = {
  paper: { sky: '맑음', edition: '주간판' },
  night: { sky: '맑은 밤', edition: '야간판' },
} as const;

/** 단추들의 눌림 상태(야간판 = 눌림)와 날씨 칸의 해·달 위치를 맞춤 */
export function syncThemeButtons() {
  const t = readTheme();
  const night = t === 'night';
  document.querySelectorAll<HTMLElement>('[data-theme-flip]').forEach((b) => {
    b.setAttribute('aria-pressed', String(night));
    if (b.classList.contains('wx') && !b.classList.contains('a-wx')) {
      b.setAttribute('aria-label', `오늘의 날씨: ${COPY[t].sky}, ${COPY[t].edition}. ${night ? '주간판(밝은 화면)' : '야간판(어두운 화면)'}으로 바꾸기`);
    }
  });
  // 해·달이 도는 횟수(반 바퀴 단위). 짝수 = 낮, 홀수 = 밤. 항상 같은 방향(왼→오)으로 계속 돎
  document.querySelectorAll<HTMLElement>('.wx-scene').forEach((s) => {
    const first = s.dataset.turn === undefined;
    let n = Number(s.dataset.turn ?? (night ? 1 : 0));
    if ((n % 2 === 1) !== night) n += 1;
    s.dataset.turn = String(n);
    s.style.setProperty('--turn', String(n));
    // 첫 표시에는 애니메이션 없이 제자리, 이후 전환부터 움직임
    if (first) requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('is-ready')));
  });
}

function apply(next: Theme) {
  document.documentElement.dataset.theme = next;
  syncThemeButtons();
  try {
    localStorage.setItem('site-theme', next);
  } catch {
    /* 저장소를 쓸 수 없는 환경에서는 이번 방문에만 적용 */
  }
}

let flipGen = 0;

export function flipTheme(from: Element) {
  const next: Theme = readTheme() === 'paper' ? 'night' : 'paper';
  const root = document.documentElement;
  if (!hasVT() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply(next);
    return;
  }
  const gen = ++flipGen;
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('theme-flip');
  const t = startVT(() => apply(next))!;
  t.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    })
    .catch(() => {});
  t.finished.catch(() => {}).finally(() => {
    if (gen === flipGen) root.classList.remove('theme-flip');
  });
}

let wired = false;
/** 문서에 한 번만: [data-theme-flip] 클릭 위임 + 문서 교체·테마 변경 때 상태 맞춤 */
export function initTheme() {
  syncThemeButtons();
  if (wired) return;
  wired = true;
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0) return;
    const b = (e.target as Element | null)?.closest?.('[data-theme-flip]');
    if (!b) return;
    e.preventDefault();
    flipTheme(b);
  });
  document.addEventListener('astro:after-swap', syncThemeButtons);
  document.addEventListener('astro:page-load', syncThemeButtons);
  new MutationObserver(syncThemeButtons).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
