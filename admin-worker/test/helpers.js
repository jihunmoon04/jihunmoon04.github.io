import { createApp } from '../src/app.js';
import { createMockGitHub } from '../mock/mock-github.js';
import { randomToken, sha256b64url } from '../src/crypto.js';

export const ADMIN = 'https://jihunmoon04.github.io';
export const DEV = 'http://localhost:4321';
export const WORKER = 'https://jihun-admin.example.workers.dev';
export const REDESIGN = 'redesign/blog-portfolio';

export const POST_MD = `---
title: '첫 글 (초안 예시)'
date: 2026-12-20
summary: '요약'
series: digital-logic
tags: ['예시']
draft: true
---

본문입니다.
`;

export const NOTE_MD = `---
title: '개인 사이트 설계 노트'
category: 'SITE LOG'
summary: '모르는 필드(category)가 있는 노트'
updatedAt: 2026-11-27
tags: ['Astro']
---

## 본문
`;

export const PROJECT_MDX = `---
title: 'Himari'
status: 'IN PROGRESS'
---
import WebSlideDeck from '@/components/WebSlideDeck';

<WebSlideDeck client:visible slides={[{ title: 'a' }]} />
`;

/** 1x1 PNG */
export const PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

export function newLayoutFiles() {
  return {
    'astro.config.mjs': 'export default {}\n',
    '.github/workflows/deploy.yml': 'name: Deploy\n',
    'src/pages/index.astro': '---\n---\n',
    'src/content/series.json': JSON.stringify([{ id: 'digital-logic', title: '디지털 회로개론' }], null, 2),
    'src/content/posts/_template.md': '---\ntitle: 템플릿\ndate: 2026-12-20\n---\n\n## 문제 상황\n',
    'src/content/posts/first-post.md': POST_MD,
    'src/content/posts/with-images/index.md': '---\ntitle: 그림 글\ndate: 2026-12-01\n---\n\n![a](./figures/a.png)\n',
    'src/content/posts/with-images/figures/a.png': Buffer.from(PNG_B64, 'base64'),
    'src/content/projects/himari/index.mdx': PROJECT_MDX,
    'src/content/projects/himari/devlog-01.mdx': '---\ntitle: DevLog\n---\n\n본문\n',
    'src/content/projects/himari/himari-slides.html': '<!doctype html><title>slides</title>',
    'src/content/archive/site-log/_course.json': '{ "title": "사이트 기록" }\n',
    'src/content/archive/site-log/2026-11-site-architecture.mdx': NOTE_MD,
    'src/content/archive/algorithms/04-dp/_part.json': '{ "title": "4장", "order": 40 }\n',
    'src/content/archive/algorithms/04-dp/01-foundations/grid-dp.md': '---\ntitle: 격자 DP\nupdatedAt: 2026-12-04\n---\n\n$x$\n',
    'src/content/archive/algorithms/04-dp/01-foundations/figures/manhattan.html': '<!doctype html>',
    'src/content/archive/algorithms/04-dp/01-foundations/figures/diagram.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  };
}

export function oldLayoutFiles() {
  return {
    'astro.config.mjs': 'export default {}\n',
    'src/content/study/algorithms/grid-dp.md': '---\ntitle: 옛 노트\n---\n',
    'src/content/logs/2026-11-site-architecture.mdx': NOTE_MD,
    'src/content/projects/himari/index.mdx': PROJECT_MDX,
  };
}

export function baseEnv(gh, overrides = {}) {
  return {
    GITHUB_CLIENT_ID: gh.clientId,
    GITHUB_CLIENT_SECRET: gh.clientSecret,
    SESSION_SECRET: 'test-session-secret-that-is-long-enough-0123456789',
    OWNER_ID: '61738655',
    OWNER_LOGIN: 'jihunmoon04',
    GITHUB_REPO: gh.repo,
    ALLOWED_BRANCHES: `main,${REDESIGN}`,
    PRODUCTION_BRANCH: 'main',
    DEFAULT_BRANCH: REDESIGN,
    ADMIN_ORIGIN: ADMIN,
    DEV_ORIGINS: DEV,
    ...overrides,
  };
}

export function setup({ env: overrides, seed = true } = {}) {
  const gh = createMockGitHub();
  if (seed) {
    gh.seedBranch('main', oldLayoutFiles());
    gh.seedBranch(REDESIGN, newLayoutFiles());
  }
  const env = baseEnv(gh, overrides);
  const app = createApp({ fetch: gh.fetch, mock: true });

  async function call(path, { method = 'GET', origin = ADMIN, token, body, headers = {}, cookie, raw } = {}) {
    const h = { ...headers };
    if (origin) h.Origin = origin;
    if (token) h.Authorization = `Bearer ${token}`;
    if (cookie) h.Cookie = cookie;
    let payload;
    if (raw !== undefined) payload = raw;
    else if (body !== undefined) {
      payload = JSON.stringify(body);
      h['Content-Type'] ??= 'application/json';
    }
    return app.fetch(new Request(`${WORKER}${path}`, { method, headers: h, body: payload }), env);
  }

  /** 로그인 전 과정을 거쳐 세션 토큰을 받는다 */
  async function login({ userKey = 'owner', origin = ADMIN, grantScope } = {}) {
    const verifier = randomToken(32);
    const challenge = await sha256b64url(verifier);
    const start = await call(`/auth/login?origin=${encodeURIComponent(origin)}&challenge=${challenge}`, { origin: null });
    const authUrl = new URL(start.headers.get('Location'));
    const cookie = start.headers.get('Set-Cookie').split(';')[0];
    const code = gh.authorize(userKey, { challenge: authUrl.searchParams.get('code_challenge'), scope: grantScope });
    const cb = await call(`/auth/callback?code=${code}&state=${authUrl.searchParams.get('state')}`, { origin: null, cookie });
    const location = cb.headers.get('Location');
    const hash = new URL(location).hash.slice(1);
    const params = new URLSearchParams(hash);
    if (!params.get('handoff')) return { error: params.get('error'), location, callback: cb };
    const ex = await call('/auth/exchange', { method: 'POST', origin, body: { handoff: params.get('handoff'), verifier } });
    const data = await ex.json();
    return { token: data.token, data, location, verifier, handoff: params.get('handoff'), exchange: ex };
  }

  return { gh, env, app, call, login };
}

export async function body(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Date.now를 잠깐 미래로 */
export async function withTimeShift(ms, fn) {
  const real = Date.now;
  Date.now = () => real() + ms;
  try {
    return await fn();
  } finally {
    Date.now = real;
  }
}
