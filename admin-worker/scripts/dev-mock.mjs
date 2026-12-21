#!/usr/bin/env node
/**
 * 로컬 모의 Worker — Cloudflare·GitHub 계정 없이 관리자 화면 전체 흐름을 시험한다.
 *
 *   cd admin-worker && npm run mock          # http://127.0.0.1:8787
 *   (다른 터미널, 저장소 루트) npm run dev    # http://localhost:4321/admin/
 *
 * - 실제 Worker 코드(src/app.js)를 Node에서 그대로 실행하고, GitHub만 메모리 속 가짜(mock/mock-github.js)로 바꾼다.
 * - 'redesign/blog-portfolio' 브랜치 = 지금 작업 폴더의 src/content (미커밋 변경 포함, 읽기만 함)
 *   'main' 브랜치 = 로컬 git의 main 커밋에 있는 src/content (옛 구조)
 * - 저장·삭제는 메모리에만 반영되고 서버를 끄면 사라진다. 디스크와 원격 저장소에는 아무것도 쓰지 않는다.
 * - GitHub 로그인 대신 /__mock/authorize 화면에서 '소유자'나 '다른 사용자'를 고른다.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';
import { createMockGitHub } from '../mock/mock-github.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const PORT = Number(arg('port', process.env.PORT || 8787));
const HOST = '127.0.0.1';
const SELF = `http://${HOST}:${PORT}`;
const ADMIN_ORIGIN = arg('admin-origin', 'http://localhost:4321');
const REDESIGN = 'redesign/blog-portfolio';

/* ------------------------------------------------------------ 씨앗 데이터 */
function readWorkingTree() {
  const files = {};
  const base = path.join(repoRoot, 'src', 'content');
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.isFile() && !e.name.startsWith('.')) {
        files[path.relative(repoRoot, full).split(path.sep).join('/')] = fs.readFileSync(full);
      }
    }
  };
  walk(base);
  return files;
}

function readGitRef(ref) {
  try {
    const list = execFileSync('git', ['ls-tree', '-r', '-z', '--name-only', ref, '--', 'src/content'], {
      cwd: repoRoot,
      maxBuffer: 64 * 1024 * 1024,
    })
      .toString('utf8')
      .split('\0')
      .filter(Boolean);
    if (!list.length) return null;
    const out = execFileSync('git', ['cat-file', '--batch'], {
      cwd: repoRoot,
      input: list.map((p) => `${ref}:${p}`).join('\n') + '\n',
      maxBuffer: 256 * 1024 * 1024,
    });
    const files = {};
    let pos = 0;
    for (const p of list) {
      const nl = out.indexOf(0x0a, pos);
      const header = out.subarray(pos, nl).toString('utf8').split(' ');
      const size = Number(header[2]);
      files[p] = Buffer.from(out.subarray(nl + 1, nl + 1 + size));
      pos = nl + 1 + size + 1;
    }
    return files;
  } catch (e) {
    console.warn(`  (git ${ref}을 읽지 못해 main을 작업 폴더 사본으로 만듭니다: ${e.message.split('\n')[0]})`);
    return null;
  }
}

const gh = createMockGitHub();
const working = readWorkingTree();
gh.seedBranch(REDESIGN, { 'astro.config.mjs': 'export default {}\n', ...working }, 'mock seed: working tree');
const mainFiles = readGitRef('main');
gh.seedBranch('main', { 'astro.config.mjs': 'export default {}\n', ...(mainFiles ?? working) }, 'mock seed: local main');

const env = {
  GITHUB_CLIENT_ID: gh.clientId,
  GITHUB_CLIENT_SECRET: gh.clientSecret,
  SESSION_SECRET: randomBytes(32).toString('base64url'),
  OWNER_ID: '61738655',
  OWNER_LOGIN: 'jihunmoon04',
  GITHUB_REPO: gh.repo,
  ALLOWED_BRANCHES: `main,${REDESIGN}`,
  PRODUCTION_BRANCH: 'main',
  DEFAULT_BRANCH: REDESIGN,
  ADMIN_ORIGIN,
  DEV_ORIGINS: 'http://127.0.0.1:4321,http://localhost:4322,http://localhost:4321',
  SESSION_TTL_MINUTES: arg('ttl', '480'),
};
env.DEV_ORIGINS = env.DEV_ORIGINS.split(',').filter((o) => o !== ADMIN_ORIGIN).join(',');

/** 브라우저에 보이는 GitHub 주소만 이 서버의 /__mock으로 바꾸고, 서버 간 호출은 가짜 GitHub로 */
const MOCK_WEB = `${SELF}/__mock`;
const mockFetch = (input, init) => {
  const req = input instanceof Request && !init ? input : new Request(input, init);
  if (req.url.startsWith(MOCK_WEB)) return gh.fetch(new Request(`https://github.com${req.url.slice(MOCK_WEB.length)}`, req));
  return gh.fetch(req);
};
const app = createApp({ fetch: mockFetch, githubWeb: MOCK_WEB, mock: true });

/* ------------------------------------------------------------ 기록 */
const log = [];
const lastHeads = { main: gh.head('main'), [REDESIGN]: gh.head(REDESIGN) };
function recordCommits() {
  for (const b of Object.keys(lastHeads)) {
    const h = gh.head(b);
    if (h !== lastHeads[b]) {
      log.push({ at: new Date().toISOString(), branch: b, head: h, message: gh.commitMessage(h) });
      console.log(`  ✎ 모의 커밋 ${b} ${h.slice(0, 7)} — ${gh.commitMessage(h)?.split('\n')[0]}`);
      lastHeads[b] = h;
    }
  }
}

/* ------------------------------------------------------------ 가짜 GitHub 승인 화면 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function authorizePage(url) {
  const q = url.searchParams;
  const redirect = q.get('redirect_uri') || '';
  if (!redirect.startsWith(`${SELF}/auth/callback`)) return [400, '<p>redirect_uri가 이 모의 Worker가 아닙니다.</p>'];
  const link = (user, label, cls) => {
    const u = new URL(`${SELF}/__mock/approve`);
    for (const k of ['state', 'redirect_uri', 'code_challenge', 'scope']) u.searchParams.set(k, q.get(k) || '');
    u.searchParams.set('user', user);
    return `<a class="${cls}" href="${esc(u)}">${label}</a>`;
  };
  return [
    200,
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>모의 GitHub 승인</title>
<style>body{font:15px/1.6 system-ui,sans-serif;max-width:520px;margin:10vh auto;padding:0 20px;color:#222}
.box{border:1px solid #ddd;border-radius:12px;padding:22px}a{display:block;margin:10px 0;padding:10px 14px;border-radius:8px;text-decoration:none;text-align:center}
.ok{background:#1f883d;color:#fff}.other{background:#eee;color:#222}.deny{color:#b3261e}code{background:#f4f4f4;padding:1px 5px;border-radius:4px}</style>
<div class="box"><h1 style="font-size:19px;margin:0 0 6px">모의 GitHub 승인 화면</h1>
<p>실제 GitHub가 아니라 로컬 모의 서버입니다. 요청 권한: <code>${esc(q.get('scope'))}</code>, PKCE: <code>${esc(q.get('code_challenge_method'))}</code></p>
${link('owner', '소유자(jihunmoon04)로 승인', 'ok')}
${link('intruder', '다른 사용자(someone-else)로 승인 — 거절되어야 함', 'other')}
${link('deny', '승인 거부', 'deny')}</div></html>`,
  ];
}

function approve(url) {
  const q = url.searchParams;
  const redirect = new URL(q.get('redirect_uri'));
  if (redirect.origin !== SELF) throw new Error('bad redirect');
  if (q.get('user') === 'deny') {
    redirect.searchParams.set('error', 'access_denied');
  } else {
    redirect.searchParams.set('code', gh.authorize(q.get('user') === 'intruder' ? 'intruder' : 'owner', { challenge: q.get('code_challenge') }));
  }
  redirect.searchParams.set('state', q.get('state') || '');
  return redirect.toString();
}

/* ------------------------------------------------------------ HTTP 서버 */
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, SELF);
    if (url.pathname === '/__mock/login/oauth/authorize') {
      const [status, html] = authorizePage(url);
      res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    }
    if (url.pathname === '/__mock/approve') {
      res.writeHead(302, { Location: approve(url) });
      return res.end();
    }
    if (url.pathname === '/__mock/log') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      return res.end(JSON.stringify({ commits: log, heads: { main: gh.head('main'), [REDESIGN]: gh.head(REDESIGN) } }, null, 2));
    }
    if (url.pathname === '/__mock/external' && req.method === 'POST') {
      // 다른 기기·GitHub 웹에서 직접 고친 것처럼 커밋 하나를 끼워 넣는다 (충돌 화면 시험용)
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const { branch = REDESIGN, path: p, content = null, message = 'external edit (mock)' } = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      const head = gh.externalCommit(branch, { [p]: content }, message);
      recordCommits();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ head }));
    }
    if (url.pathname === '/__mock/file') {
      const buf = gh.readFile(url.searchParams.get('branch') || REDESIGN, url.searchParams.get('path') || '');
      res.writeHead(buf ? 200 : 404, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      return res.end(buf ?? '');
    }

    const chunks = [];
    for await (const c of req) chunks.push(c);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
      else if (v !== undefined) headers.set(k, v);
    }
    const hasBody = !['GET', 'HEAD'].includes(req.method) && chunks.length > 0;
    const request = new Request(url, { method: req.method, headers, body: hasBody ? Buffer.concat(chunks) : undefined });
    const response = await app.fetch(request, env);
    recordCommits();

    const out = {};
    response.headers.forEach((v, k) => {
      if (k !== 'set-cookie') out[k] = v;
    });
    const cookies = response.headers.getSetCookie?.() ?? [];
    if (cookies.length) out['set-cookie'] = cookies;
    res.writeHead(response.status, out);
    if (response.body) {
      const buf = Buffer.from(await response.arrayBuffer());
      res.end(buf);
    } else res.end();
    const tag = response.status >= 400 ? '!' : ' ';
    if (!url.pathname.startsWith('/__mock')) console.log(`${tag} ${req.method} ${url.pathname} → ${response.status}`);
  } catch (e) {
    console.error(e);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('mock server error');
  }
});

server.listen(PORT, HOST, () => {
  const count = (b) => gh.listFiles(b).length;
  console.log(`
  관리자 모의 Worker: ${SELF}   (GitHub·Cloudflare 없이, 메모리에만 저장)
  - ${REDESIGN}: 작업 폴더 src/content 사본 (${count(REDESIGN)}개 파일)
  - main: ${mainFiles ? '로컬 git main의 src/content (옛 구조)' : '작업 폴더 사본'} (${count('main')}개 파일, 운영 브랜치로 취급)
  - 관리자 화면 주소: ${ADMIN_ORIGIN}/admin/  (다른 터미널에서 저장소 루트의 'npm run dev')
  - 커밋 기록: ${SELF}/__mock/log
  끄려면 Ctrl+C. 끄면 모의 저장 내용은 사라집니다.
`);
});
