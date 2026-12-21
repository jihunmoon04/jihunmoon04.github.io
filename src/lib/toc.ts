/** 머리글 '목차' 메뉴: 바깥을 누르거나 Esc, 항목을 고르면 닫힘 */
export function initTocMenu() {
  const menu = document.querySelector<HTMLDetailsElement>('.toc-menu');
  if (!menu) return;
  document.addEventListener('click', (e) => {
    if (!menu.open) return;
    const target = e.target as Node;
    if (!menu.contains(target) || (target as Element).closest?.('.toc a')) menu.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });
}

/** 목차(.toc)에서 지금 읽고 있는 절을 강조 */
export function initToc() {
  const links = new Map<string, HTMLAnchorElement>();
  document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]').forEach((a) => {
    links.set(decodeURIComponent(a.hash.slice(1)), a);
  });
  if (links.size === 0) return;

  const headings = [...links.keys()].map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);

  // 수식이 든 제목: 빌드 때 뽑은 글자는 KaTeX의 여러 표현이 겹쳐 있으므로, 화면에 그려진 제목을 그대로 옮겨 씀
  headings.forEach((h) => {
    if (!h.querySelector('.katex')) return;
    const clone = h.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.katex-mathml, a').forEach((el) => el.remove());
    links.get(h.id)?.replaceChildren(...clone.childNodes);
  });
  const setActive = (id: string) => links.forEach((a, key) => a.classList.toggle('is-active', key === id));

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (visible.length > 0) setActive(visible[0].target.id);
    },
    { rootMargin: '0px 0px -70% 0px', threshold: 0 }
  );
  headings.forEach((h) => observer.observe(h));
}
