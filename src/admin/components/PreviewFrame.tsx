/**
 * 미리보기 — 스크립트가 꺼진 sandbox iframe(allow-same-origin만).
 * 부모 페이지의 스타일시트를 복제해 실제 글 페이지와 같은 모양(배경·밝기·글꼴·코드·수식)으로 보인다.
 * 안의 링크는 이동하지 않고, 외부 주소만 새 탭으로 연다.
 */
import { useEffect, useRef, useState } from 'react';

interface Props {
  html: string;
  title: string;
  metaLine: string;
  backdrop?: string;
  resolveImage: (repoPath: string) => Promise<string | null>;
}

const SKELETON = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body class="adm-preview-body"><main class="sheet is-read adm-preview-sheet"><article class="article"><header class="article-head"><h1 id="pv-title"></h1><div class="meta dotted" id="pv-meta"></div></header><div class="prose" id="pv-root"></div></article></main></body></html>`;

export default function PreviewFrame({ html, title, metaLine, backdrop, resolveImage }: Props) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const backdropRef = useRef(backdrop);
  backdropRef.current = backdrop;

  useEffect(() => {
    const iframe = ref.current;
    if (!iframe) return;
    let observer: MutationObserver | null = null;
    const onLoad = () => {
      const doc = iframe.contentDocument;
      if (!doc) return;
      for (const node of document.querySelectorAll('link[rel="stylesheet"], style')) doc.head.appendChild(node.cloneNode(true));
      const sync = () => {
        doc.documentElement.dataset.theme = document.documentElement.dataset.theme ?? 'paper';
        doc.documentElement.dataset.backdrop = backdropRef.current || document.documentElement.dataset.backdrop || 'city';
      };
      sync();
      observer = new MutationObserver(sync);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-backdrop'] });
      doc.addEventListener('click', (e) => {
        const a = (e.target as Element | null)?.closest?.('a');
        if (!a) return;
        e.preventDefault();
        const href = a.getAttribute('href') ?? '';
        if (href.startsWith('#')) {
          doc.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView({ block: 'start' });
        } else if (/^https?:\/\//i.test(href)) {
          window.open(href, '_blank', 'noopener,noreferrer');
        }
      });
      setReady(true);
    };
    iframe.addEventListener('load', onLoad);
    iframe.srcdoc = SKELETON;
    return () => {
      iframe.removeEventListener('load', onLoad);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    const doc = ref.current?.contentDocument;
    if (!ready || !doc) return;
    doc.documentElement.dataset.backdrop = backdrop || document.documentElement.dataset.backdrop || 'city';
  }, [backdrop, ready]);

  useEffect(() => {
    const doc = ref.current?.contentDocument;
    if (!ready || !doc) return;
    const root = doc.getElementById('pv-root');
    if (!root) return;
    doc.getElementById('pv-title')!.textContent = title || '(제목 없음)';
    doc.getElementById('pv-meta')!.textContent = metaLine;
    root.innerHTML = html;
    let alive = true;
    root.querySelectorAll<HTMLImageElement>('img[data-adm-src]').forEach((img) => {
      const path = img.dataset.admSrc!;
      img.classList.add('adm-img-loading');
      resolveImage(path).then((url) => {
        if (!alive) return;
        img.classList.remove('adm-img-loading');
        if (url) img.src = url;
        else {
          img.classList.add('adm-img-missing');
          img.alt = `${img.alt || '그림'} — 미리보기에서 불러오지 못함 (${path.split('/').pop()})`;
        }
      });
    });
    return () => {
      alive = false;
    };
  }, [html, title, metaLine, ready, resolveImage]);

  return <iframe ref={ref} className="adm-preview-frame" title="미리보기 (스크립트 실행 안 됨)" sandbox="allow-same-origin" />;
}
