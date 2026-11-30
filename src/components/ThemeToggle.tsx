import { useEffect, useState, type MouseEvent } from 'react';
import { startVT } from '@/lib/theme';

type Theme = 'paper' | 'night';

interface Props {
  /** box: 1면 제호 옆 날씨 칸 · mini: 내부 면 제호 옆 작은 표시 */
  variant?: 'box' | 'mini';
}

const readTheme = (): Theme => (document.documentElement.dataset.theme === 'night' ? 'night' : 'paper');

const COPY = {
  paper: { sky: '맑음', edition: '주간판', note: '집중하기 좋은 날', hint: '눌러서 밤으로' },
  night: { sky: '맑은 밤', edition: '야간판', note: '몰입하기 좋은 밤', hint: '눌러서 아침으로' },
} as const;

/**
 * 신문 '오늘의 날씨' 칸 = 주간판(밝게) ↔ 야간판(어둡게) 전환 버튼.
 * 해가 지고 달이 뜨는 작은 모션 + 누른 자리에서 잉크가 번지듯 화면이 바뀝니다.
 */
export default function ThemeToggle({ variant = 'box' }: Props) {
  const [theme, setTheme] = useState<Theme>('paper');
  // 해·달이 도는 횟수(반 바퀴 단위). 짝수 = 낮, 홀수 = 밤. 항상 같은 방향(왼→오)으로 계속 돎
  const [turns, setTurns] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      const t = readTheme();
      setTheme(t);
      setTurns((n) => ((n % 2 === 1) === (t === 'night') ? n : n + 1));
    };
    sync();
    // 첫 표시에는 애니메이션 없이 제자리, 이후 전환부터 움직임
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    document.addEventListener('astro:after-swap', sync);
    // 같은 문서 안의 다른 날씨 칸(책의 다른 면)과 상태를 맞춤
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('astro:after-swap', sync);
      observer.disconnect();
    };
  }, []);

  const apply = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('site-theme', next);
    } catch {
      /* 저장소를 쓸 수 없는 환경에서는 이번 방문에만 적용 */
    }
    setTheme(next);
  };

  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next: Theme = theme === 'paper' ? 'night' : 'paper';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    if (!(window as unknown as { __vt?: unknown }).__vt || reduce) {
      apply(next);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.classList.add('theme-flip');
    const transition = startVT(() => apply(next))!;
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 750, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
    transition.finished.finally(() => root.classList.remove('theme-flip'));
  };

  const copy = COPY[theme];
  const isNight = theme === 'night';

  return (
    <button
      type="button"
      className={`wx wx-${variant}`}
      onClick={toggle}
      aria-pressed={isNight}
      aria-label={`오늘의 날씨: ${copy.sky}, ${copy.edition}. ${isNight ? '주간판(밝은 화면)' : '야간판(어두운 화면)'}으로 바꾸기`}
    >
      {variant === 'box' && <span className="wx-k">오늘의 날씨</span>}
      {variant === 'box' && (
        <span className={`wx-scene ${ready ? 'is-ready' : ''}`} style={{ ['--turn' as string]: turns }} aria-hidden="true">
          <span className="wx-sky-stars">
            <i style={{ left: '14%', top: '22%' }} />
            <i style={{ left: '30%', top: '9%' }} />
            <i style={{ left: '78%', top: '16%' }} />
            <i style={{ left: '90%', top: '40%' }} />
          </span>
          {/* 해와 달이 같은 축에 반대편으로 붙어 함께 돎: 해가 오른쪽 아래로 지면 달이 왼쪽 아래에서 떠오름 */}
          <span className="wx-orbit">
            <span className="wx-sun">
              <svg viewBox="0 0 40 40">
                <g className="rays">
                  {Array.from({ length: 12 }, (_, i) => (
                    <line key={i} x1="20" y1="2" x2="20" y2="7" transform={`rotate(${i * 30} 20 20)`} />
                  ))}
                </g>
                <circle cx="20" cy="20" r="9" />
              </svg>
            </span>
            <span className="wx-moon">
              <svg viewBox="0 0 40 40">
                <path d="M26 8a13 13 0 1 0 6 23A11 11 0 0 1 26 8z" />
              </svg>
            </span>
          </span>
          <span className="wx-earth" />
        </span>
      )}
      <span className="wx-body">
        <svg className="wx-icon" viewBox="0 0 40 40" aria-hidden="true">
          <g className="wx-rays">
            {Array.from({ length: 8 }, (_, i) => (
              <line key={i} x1="20" y1="3" x2="20" y2="8" transform={`rotate(${i * 45} 20 20)`} />
            ))}
          </g>
          <g className="wx-stars">
            <circle cx="6" cy="9" r="1.1" />
            <circle cx="33" cy="6" r="0.9" />
            <circle cx="34" cy="31" r="1" />
          </g>
          <circle className="wx-disc" cx="20" cy="20" r="9" />
          <circle className="wx-bite" cx="20" cy="20" r="8.2" />
        </svg>
        <span className="wx-v">
          <b>{copy.sky}</b>
          <small>{copy.edition}</small>
        </span>
      </span>
      {variant === 'box' && (
        <span className="wx-note">
          {copy.note} · <span className="wx-hint">{copy.hint}</span>
        </span>
      )}
    </button>
  );
}
