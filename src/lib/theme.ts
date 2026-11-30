/**
 * 주간판(밝게) ↔ 야간판(어둡게) 전환 — 누른 자리에서 잉크가 번지듯 화면이 바뀜.
 * 1면·내부 면의 날씨 칸(ThemeToggle)과 같은 저장 키·연출을 씁니다. 속지 상단의 작은 단추가 부름.
 */
export type Theme = 'paper' | 'night';

export const readTheme = (): Theme => (document.documentElement.dataset.theme === 'night' ? 'night' : 'paper');

/** 브라우저 기본 화면 전환 — 라우터에는 숨겨 두었으므로(BaseLayout) 보관해 둔 원래 함수를 씀 */
export function startVT(update: () => void): ViewTransition | null {
  const vt = (window as unknown as { __vt?: (cb: () => void) => ViewTransition }).__vt;
  return vt ? vt(update) : document.startViewTransition ? document.startViewTransition(update) : null;
}
const hasVT = () => !!(window as unknown as { __vt?: unknown }).__vt || !!document.startViewTransition;

/** 속지 상단 단추들의 눌림 상태(야간판 = 눌림)를 맞춤 */
export function syncThemeButtons() {
  const night = readTheme() === 'night';
  document.querySelectorAll('[data-theme-flip]').forEach((b) => b.setAttribute('aria-pressed', String(night)));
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

export function flipTheme(from: Element) {
  const next: Theme = readTheme() === 'paper' ? 'night' : 'paper';
  const root = document.documentElement;
  if (!hasVT() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply(next);
    return;
  }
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
  t.finished.finally(() => root.classList.remove('theme-flip'));
}
