/**
 * 본문 그림(원본 HTML 시뮬레이터, `![설명](./sim.html)` → .viz-frame iframe[data-src])
 * - 화면 가까이 오면 그때 불러옴
 * - 같은 사이트 파일이라 높이를 내용에 맞추고(크기를 정해 둔 그림은 그대로), 밝게/어둡게를 알려 줌.
 *   <meta name="color-scheme" content="light dark">가 있는 그림은 스스로 어두운 색을 맞춘다고 보고 덮지 않음
 */
const syncTheme = (doc: Document) => {
  doc.documentElement.dataset.theme = document.documentElement.dataset.theme === 'night' ? 'night' : 'paper';
};

function wire(f: HTMLIFrameElement, frame: HTMLElement) {
  f.addEventListener(
    'load',
    () => {
      let doc: Document | null = null;
      try {
        doc = f.contentDocument;
      } catch {
        doc = null;
      }
      frame.classList.add('is-live');
      if (!doc?.documentElement) return;
      syncTheme(doc);
      frame.classList.toggle('is-themed', !!doc.querySelector('meta[name="color-scheme"][content*="dark"]'));
      if (frame.hasAttribute('data-fixed')) return;
      const root = doc.documentElement;
      const fit = () => {
        const h = Math.ceil(root.getBoundingClientRect().height);
        // 틀의 높이는 테두리를 포함(border-box)하므로 그만큼 더해야 그림에 스크롤바가 생기지 않음
        const border = frame.offsetHeight - frame.clientHeight;
        if (h > 40) frame.style.height = `${Math.min(h, 2400) + border}px`;
      };
      fit();
      const W = f.contentWindow as (Window & typeof globalThis) | null;
      if (W?.ResizeObserver) new W.ResizeObserver(fit).observe(doc.body ?? root);
    },
    { once: true }
  );
  f.src = f.dataset.src!;
}

export function initFigures() {
  const frames = [...document.querySelectorAll<HTMLIFrameElement>('.viz-frame iframe[data-src]')];
  if (frames.length === 0) return;
  const mount = (f: HTMLIFrameElement) => {
    const frame = f.closest<HTMLElement>('.viz-frame');
    if (frame && !f.getAttribute('src')) wire(f, frame);
  };
  if (!('IntersectionObserver' in window)) {
    frames.forEach(mount);
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        mount(e.target as HTMLIFrameElement);
      }
    },
    { rootMargin: '600px 0px' }
  );
  frames.forEach((f) => io.observe(f));

  new MutationObserver(() => {
    document.querySelectorAll<HTMLIFrameElement>('.viz-frame iframe[src]').forEach((f) => {
      try {
        if (f.contentDocument?.documentElement) syncTheme(f.contentDocument);
      } catch {
        /* 다른 사이트의 그림은 건드리지 않음 */
      }
    });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
