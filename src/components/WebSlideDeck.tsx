import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';

export interface SlideItem {
  kicker: string;
  title: string;
  body: string;
  bullets?: string[];
  code?: string;
}

interface Props {
  deckTitle: string;
  slides: SlideItem[];
  standaloneUrl?: string;
}

type Direction = 'next' | 'prev' | null;

export default function WebSlideDeck({ deckTitle, slides, standaloneUrl }: Props) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<Direction>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const touchX = useRef<number | null>(null);
  const deckRef = useRef<HTMLDivElement>(null);

  const total = slides.length;
  const current = slides[index] ?? slides[0];

  const go = useCallback(
    (target: number) => {
      if (total === 0) return;
      const nextIndex = (target + total) % total;
      if (nextIndex === index) return;
      setDir(target > index ? 'next' : 'prev');
      setIndex(nextIndex);
    },
    [index, total]
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && fullscreen)) {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      go(index - 1);
    } else if (e.key === 'Escape' && fullscreen) {
      setFullscreen(false);
    }
  };

  useEffect(() => {
    if (!fullscreen) return;
    deckRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [fullscreen]);

  if (!current) return null;

  // 전체화면은 문서 맨 바깥(body)에 그림 — 기사 띠처럼 transform이 걸린 조상 안에서는
  // position: fixed가 화면이 아니라 그 조상을 기준으로 잡혀 단추가 화면 밖으로 밀려남
  const deck = (
    <div
      ref={deckRef}
      className={`widget-panel slide-deck ${fullscreen ? 'fullscreen' : ''}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      role="region"
      aria-roledescription="슬라이드"
      aria-label={deckTitle}
    >
      <div className="widget-header">
        <div>
          <span className="kicker">
            발표자료 · {index + 1} / {total}
          </span>
          <h3 className="widget-title">{deckTitle}</h3>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {standaloneUrl && (
            <a href={standaloneUrl} target="_blank" rel="noreferrer" className="btn-ui">
              새 창 ↗
            </a>
          )}
          <button type="button" className="btn-ui" onClick={() => setFullscreen((v) => !v)}>
            {fullscreen ? '닫기 (ESC)' : '전체화면 발표'}
          </button>
        </div>
      </div>

      <div
        className="slide-stage"
        onTouchStart={(e) => {
          touchX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
          if (Math.abs(dx) > 44) go(index + (dx < 0 ? 1 : -1));
          touchX.current = null;
        }}
      >
        <div key={index} className={`slide-canvas ${dir ? `turn-${dir}` : ''}`} aria-live="polite">
          <div>
            <span className="kicker">{current.kicker}</span>
            <h2 style={{ fontSize: fullscreen ? undefined : '1.45rem' }}>{current.title}</h2>
            <p>{current.body}</p>
            {current.bullets && current.bullets.length > 0 && (
              <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
                {current.bullets.map((b) => (
                  <li key={b} style={{ marginBottom: 4 }}>
                    {b}
                  </li>
                ))}
              </ul>
            )}
            {current.code && (
              <pre>
                <code>{current.code}</code>
              </pre>
            )}
          </div>
        </div>
      </div>

      <div className="slide-foot">
        <div className="slide-dots" role="tablist" aria-label="슬라이드 선택">
          {slides.map((s, idx) => (
            <button
              key={`${idx}-${s.title}`}
              type="button"
              role="tab"
              aria-label={`${idx + 1}번 슬라이드: ${s.title}`}
              aria-current={idx === index ? 'true' : undefined}
              aria-selected={idx === index}
              onClick={() => go(idx)}
            />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn-ui" onClick={() => go(index - 1)} aria-label="이전 슬라이드">
            ← 이전
          </button>
          <button type="button" className="btn-ui" onClick={() => go(index + 1)} aria-label="다음 슬라이드">
            다음 →
          </button>
        </div>
      </div>
    </div>
  );
  if (!fullscreen) return deck;
  return (
    <>
      <div className="widget-panel slide-deck-hold" aria-hidden="true">
        발표자료를 전체화면으로 보는 중
      </div>
      {createPortal(deck, document.body)}
    </>
  );
}
