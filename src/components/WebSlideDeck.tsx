import { useEffect, useState } from 'react';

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

export default function WebSlideDeck({ deckTitle, slides, standaloneUrl }: Props) {
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const current = slides[index] ?? slides[0];
  const progress = ((index + 1) / slides.length) * 100;

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!fullscreen) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setIndex((i) => (i + 1) % slides.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((i) => (i - 1 + slides.length) % slides.length);
      } else if (e.key === 'Escape') {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen, slides.length]);

  return (
    <div className={`widget-panel slide-deck ${fullscreen ? 'fullscreen' : ''}`}>
      <div className="widget-header">
        <div>
          <span className="kicker" style={{ marginBottom: 2 }}>
            HTML WEB SLIDES // {index + 1} / {slides.length}
          </span>
          <h3 className="widget-title">{deckTitle}</h3>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {standaloneUrl && (
            <a href={standaloneUrl} target="_blank" rel="noreferrer" className="btn-ui" style={{ textDecoration: 'none' }}>
              새 창으로 열기 ↗
            </a>
          )}
          <button type="button" className="btn-ui" onClick={() => setFullscreen((v) => !v)}>
            {fullscreen ? '전체화면 닫기 (ESC)' : '전체화면 발표 ⛶'}
          </button>
        </div>
      </div>

      <div className="slide-progress" aria-hidden="true">
        <div className="slide-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="slide-canvas">
        <div>
          <span className="kicker">{current.kicker}</span>
          <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-display)', fontSize: fullscreen ? '2rem' : '1.45rem' }}>
            {current.title}
          </h2>
          <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: fullscreen ? '1.1rem' : '0.95rem' }}>
            {current.body}
          </p>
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
            <pre style={{ marginTop: 12, padding: 12, border: '1px solid var(--border-soft)', background: 'var(--surface)' }}>
              <code>{current.code}</code>
            </pre>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 5 }}>
            {slides.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                className={`btn-ui ${idx === index ? 'active' : ''}`}
                onClick={() => setIndex(idx)}
                style={{ padding: '4px 9px' }}
              >
                {idx + 1}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn-ui" onClick={prev}>
              ◀ PREV
            </button>
            <button type="button" className="btn-ui" onClick={next}>
              NEXT ▶
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
