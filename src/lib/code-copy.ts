type CopyOutcome = 'copied' | 'selected' | 'failed';

async function copyCode(text: string, codeEl: Element): Promise<CopyOutcome> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      /* 아래 선택 폴백으로 진행 */
    }
  }
  try {
    const sel = window.getSelection();
    if (!sel) return 'failed';
    const range = document.createRange();
    range.selectNodeContents(codeEl);
    sel.removeAllRanges();
    sel.addRange(range);
    return sel.rangeCount > 0 ? 'selected' : 'failed';
  } catch {
    return 'failed';
  }
}

/**
 * 빌드 시 rehypeCodeBlocks가 삽입한 .prose .code-block의 복사 버튼에 이벤트를 연결합니다.
 * astro:page-load마다 호출되므로 data-copy-wired로 중복 리스너 등록을 방지합니다.
 */
export function initCodeCopy() {
  document.querySelectorAll<HTMLElement>('.prose .code-block').forEach((block) => {
    const btn = block.querySelector<HTMLButtonElement>(':scope > .code-bar .code-copy');
    const status = block.querySelector<HTMLElement>(':scope > .code-bar .code-status');
    const pre = block.querySelector<HTMLPreElement>(':scope > pre.astro-code');
    if (!btn || !pre || btn.dataset.copyWired === '1') return;

    btn.dataset.copyWired = '1';
    let resetTimer = 0;

    btn.addEventListener('click', async () => {
      const codeEl = pre.querySelector('code') ?? pre;
      const text = codeEl.textContent ?? '';
      const outcome = await copyCode(text, codeEl);

      if (outcome === 'copied') {
        btn.textContent = '복사됨';
        btn.dataset.copied = '1';
        if (status) {
          status.textContent = '복사되었습니다.';
          status.dataset.hint = '0';
        }
      } else if (outcome === 'selected') {
        btn.textContent = '선택됨';
        delete btn.dataset.copied;
        if (status) {
          status.textContent = '선택됨 — Ctrl+C(⌘+C)로 복사하세요.';
          status.dataset.hint = '1';
        }
      } else {
        btn.textContent = '복사 실패';
        delete btn.dataset.copied;
        if (status) {
          status.textContent = '자동 복사 실패 — 직접 선택해 복사하세요.';
          status.dataset.hint = '1';
        }
      }

      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        btn.textContent = '복사';
        delete btn.dataset.copied;
      }, 1800);
    });
  });
}
