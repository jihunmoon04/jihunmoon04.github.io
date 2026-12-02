/**
 * 기사 하단 코멘트(Utterances · GitHub Issues) — Astro ClientRouter 이동과 주간/야간판 전환을 맞춤.
 *
 * - client.js가 생성하는 iframe에는 기본 loading="lazy"가 붙어 있어 하단 근처에 올 때 로드됨
 * - GitHub OAuth 로그인 후 ?utterances= 쿼리로 돌아온 경우에도 바로 세션이 저장되도록 astro:page-load에서 스크립트를 붙임
 * - 주간판(paper) ↔ 야간판(night) 전환 시 postMessage({ type: 'set-theme' })로 iframe 테마를 즉시 바꿈
 */
import { readTheme } from '@/lib/theme';

const ORIGIN = 'https://utteranc.es';
const utterancesTheme = () => (readTheme() === 'night' ? 'github-dark' : 'github-light');

let wired = false;
let activeBox: HTMLElement | null = null;
let initialTheme: string | null = null;
let frameReady = false;

function syncCommentsTheme() {
  const box = activeBox;
  if (!box || !box.isConnected) return;
  const frame = box.querySelector<HTMLIFrameElement>('iframe.utterances-frame');
  if (!frame?.contentWindow) return;
  frame.contentWindow.postMessage({ type: 'set-theme', theme: utterancesTheme() }, ORIGIN);
}

function wireOnce() {
  if (wired) return;
  wired = true;

  new MutationObserver(syncCommentsTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  // iframe 로딩 중에 테마를 바꿨을 때 첫 resize 신호를 받으면 한 번 더 동기화
  window.addEventListener('message', (e) => {
    if (e.origin !== ORIGIN) return;
    const data = e.data as { type?: string } | null;
    if (data?.type !== 'resize') return;
    if (!frameReady) {
      frameReady = true;
      if (initialTheme && initialTheme !== utterancesTheme()) {
        syncCommentsTheme();
      }
    }
  });
}

export function initComments() {
  wireOnce();
  const box = document.querySelector<HTMLElement>('[data-comments-box]');
  if (!box) {
    activeBox = null;
    initialTheme = null;
    frameReady = false;
    return;
  }
  if (box.dataset.mounted === '1') {
    activeBox = box;
    syncCommentsTheme();
    return;
  }
  const repo = box.dataset.repo;
  const term = box.dataset.term;
  if (!repo || !term) return;

  box.dataset.mounted = '1';
  activeBox = box;
  frameReady = false;
  const theme = utterancesTheme();
  initialTheme = theme;

  const script = document.createElement('script');
  script.src = `${ORIGIN}/client.js`;
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.setAttribute('repo', repo);
  script.setAttribute('issue-term', term);
  script.setAttribute('theme', theme);
  const label = box.dataset.label;
  if (label) script.setAttribute('label', label);

  box.replaceChildren(script);
}
