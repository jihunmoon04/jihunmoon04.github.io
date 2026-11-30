import { useEffect, useRef, useState } from 'react';

interface Props {
  src: string;
  title?: string;
}

/**
 * PDF 도판. 브라우저 내장 뷰어(iframe) 대신 pdf.js로 쪽마다 그려 기사 폭에 맞춰 세로로 이어 붙입니다.
 * 확대·축소 연출 안에서도 모양이 깨지지 않고, 모바일에서도 같은 모습으로 읽힙니다.
 * 처음에는 첫 쪽만, '모두 펼치기'를 누르면 나머지 쪽을 그립니다.
 */
export default function PdfViewer({ src, title = '첨부 PDF 문서' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const doc = useRef<any>(null);
  const [pages, setPages] = useState(0);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [width, setWidth] = useState(0);

  const fileName = decodeURIComponent(src.split('/').pop() ?? 'document.pdf');

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
        pdfjs.GlobalWorkerOptions.workerSrc = worker;
        // verbosity 0 = 오류만 (파일 구조를 다시 읽는다는 등의 경고는 콘솔에 남기지 않음)
        const d = await pdfjs.getDocument({ url: new URL(src, location.href).href, verbosity: 0 }).promise;
        if (dead) return void d.destroy();
        doc.current = d;
        setPages(d.numPages);
        setState('ready');
      } catch (err) {
        console.warn('[PdfViewer]', src, err);
        if (!dead) setState('error');
      }
    })();
    return () => {
      dead = true;
      doc.current?.destroy?.();
      doc.current = null;
    };
  }, [src]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.round(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const d = doc.current;
    const el = box.current;
    if (state !== 'ready' || !d || !el || width === 0) return;
    let cancelled = false;
    (async () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const canvases = [...el.querySelectorAll<HTMLCanvasElement>('canvas')];
      for (let n = 1; n <= canvases.length; n++) {
        const c = canvases[n - 1];
        if (cancelled) return;
        if (c.dataset.w === String(width)) continue;
        const page = await d.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: (width / base.width) * dpr });
        c.width = Math.floor(vp.width);
        c.height = Math.floor(vp.height);
        c.style.aspectRatio = `${base.width} / ${base.height}`;
        await page.render({ canvas: c, viewport: vp } as any).promise;
        c.dataset.rendered = '1';
        c.dataset.w = String(width);
      }
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [state, pages, open, width]);

  const shown = state === 'ready' ? (open ? pages : Math.min(1, pages)) : 1;

  return (
    <div className="widget-panel pdf-panel">
      <div className="widget-header">
        <div>
          <span className="kicker">PDF 자료</span>
          <h3 className="widget-title">{title}</h3>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <a href={src} target="_blank" rel="noreferrer" className="btn-ui">
            새 탭 ↗
          </a>
          <a href={src} download={fileName} className="btn-ui">
            내려받기 ↓
          </a>
        </div>
      </div>

      <div className="pdf-pages" ref={box}>
        {state === 'error' ? (
          <p className="pdf-note">미리보기를 불러오지 못했습니다. ‘새 탭’으로 열어 주세요.</p>
        ) : (
          Array.from({ length: shown }, (_, i) => <canvas key={i} className="pdf-page" aria-label={`${title} ${i + 1}쪽`} />)
        )}
      </div>

      {state === 'ready' && pages > 1 && (
        <button type="button" className="btn-ui pdf-more" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? '접기 ▲' : `${pages}쪽 모두 펼치기 ▼`}
        </button>
      )}
    </div>
  );
}
