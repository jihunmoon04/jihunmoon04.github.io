/**
 * 밝게 ↔ 어둡게 전환. 값은 <html data-theme="paper|night">와 localStorage 'site-theme'에 저장
 * (예전 노트의 시뮬레이터·Java 보기 페이지가 같은 값을 읽으므로 이름을 그대로 둠).
 */
export type Theme = 'paper' | 'night';

export const readTheme = (): Theme => (document.documentElement.dataset.theme === 'night' ? 'night' : 'paper');

function sync() {
  const night = readTheme() === 'night';
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(night));
    b.setAttribute('aria-label', night ? '밝은 화면으로 바꾸기' : '어두운 화면으로 바꾸기');
  });
}

export function initTheme() {
  sync();
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const next: Theme = readTheme() === 'night' ? 'paper' : 'night';
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('site-theme', next);
      } catch {
        /* 저장소를 쓸 수 없으면 이번 방문에만 적용 */
      }
      sync();
    })
  );
}
