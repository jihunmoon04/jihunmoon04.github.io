/**
 * 기사 하단 코멘트(Utterances · GitHub Issues) — Astro ClientRouter 이동과 주간/야간판 전환을 맞춤.
 *
 * - client.js 대신 utterances.html iframe을 직접 마운트해
 *   1) OAuth 복귀 시 history.replaceState가 Astro의 history.state를 지우는 문제(H1)와
 *   2) 기사 이동마다 window message 리스너가 누적되는 문제(M2)를 함께 방지
 * - resize 메시지(e.source 일치 확인)로 높이를 맞추고, 주간/야간판 전환 시 postMessage({ type: 'set-theme' }) 전송
 */
import { readTheme } from '@/lib/theme';

const ORIGIN = 'https://utteranc.es';
const SESSION_KEY = 'utterances-session';
const utterancesTheme = () => (readTheme() === 'night' ? 'github-dark' : 'github-light');

let wired = false;
let activeBox: HTMLElement | null = null;
let initialTheme: string | null = null;
let frameReady = false;
let lastResizeAt = 0;

/** 최근 Utterances iframe 높이가 커졌는지 확인 (↓ 키 연타로 코멘트를 건너뛰는 것 방지) */
export function commentsRecentlyResized(ms = 450) {
  return lastResizeAt > 0 && performance.now() - lastResizeAt < ms;
}

function consumeOAuthToken(): string {
  const url = new URL(location.href);
  const token = url.searchParams.get('utterances');
  if (token) {
    try {
      localStorage.setItem(SESSION_KEY, token);
    } catch {
      /* 저장소를 쓸 수 없으면 이번 방문에만 사용 */
    }
    url.searchParams.delete('utterances');
    history.replaceState(history.state, document.title, url.href);
    return token;
  }
  try {
    return localStorage.getItem(SESSION_KEY) || '';
  } catch {
    return '';
  }
}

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

  // 단일 message 리스너: 활성 iframe의 resize만 반영하고 로딩 중 테마 변경을 보정
  window.addEventListener('message', (e) => {
    if (e.origin !== ORIGIN) return;
    const box = activeBox;
    if (!box || !box.isConnected) return;
    const wrap = box.querySelector<HTMLElement>('.utterances');
    const frame = wrap?.querySelector<HTMLIFrameElement>('iframe.utterances-frame');
    if (!wrap || !frame || e.source !== frame.contentWindow) return;

    const data = e.data as { type?: string; height?: number } | null;
    if (data?.type !== 'resize' || !data.height) return;

    wrap.style.height = `${data.height}px`;
    lastResizeAt = performance.now();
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
    lastResizeAt = 0;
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
  lastResizeAt = 0;
  const theme = utterancesTheme();
  initialTheme = theme;

  const session = consumeOAuthToken();
  const loc = new URL(location.href);
  const canonical = document.querySelector<HTMLLinkElement>("link[rel='canonical']");
  const descMeta = document.querySelector<HTMLMetaElement>("meta[name='description']");
  const ogTitleMeta = document.querySelector<HTMLMetaElement>("meta[property='og:title'],meta[name='og:title']");

  let desc = descMeta?.content ?? '';
  const encodedLen = encodeURIComponent(desc).length;
  if (encodedLen > 1000) {
    desc = desc.slice(0, Math.floor((1000 * desc.length) / encodedLen));
  }

  const params = new URLSearchParams({
    repo,
    'issue-term': term,
    theme,
    url: canonical ? canonical.href : `${loc.origin}${loc.pathname}${loc.search}`,
    origin: loc.origin,
    pathname: loc.pathname.length < 2 ? 'index' : loc.pathname.slice(1).replace(/\.\w+$/, ''),
    title: document.title,
    description: desc,
    'og:title': ogTitleMeta?.content ?? '',
    session,
  });
  const label = box.dataset.label;
  if (label) params.set('label', label);

  const wrap = document.createElement('div');
  wrap.className = 'utterances';
  const frame = document.createElement('iframe');
  frame.className = 'utterances-frame';
  frame.title = 'Comments';
  frame.scrolling = 'no';
  frame.loading = 'lazy';
  frame.src = `${ORIGIN}/utterances.html?${params.toString()}`;
  wrap.append(frame);
  box.replaceChildren(wrap);
}
