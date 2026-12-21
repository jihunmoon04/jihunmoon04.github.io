import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PNG_B64, POST_MD, REDESIGN, body, setup } from './helpers.js';

const gitSha = (text) => {
  const buf = Buffer.from(text, 'utf8');
  return createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex');
};

async function authed(opts) {
  const ctx = setup(opts);
  const { token } = await ctx.login();
  const api = (path, o = {}) => ctx.call(path, { token, ...o });
  const commit = (b) => api('/api/commit', { method: 'POST', body: b });
  return { ...ctx, token, api, commit };
}

const fileSha = (gh, branch, path) => {
  const buf = gh.readFile(branch, path);
  return buf ? createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex') : null;
};

/* ------------------------------------------------------------ 목록 */
test('tree: 허용된 브랜치만, 세 영역 파일만, 구조(새/옛) 감지', async () => {
  const { api } = await authed();
  let res = await api('/api/tree?branch=feature/x');
  assert.equal(res.status, 403);
  assert.equal((await body(res)).error.code, 'branch_not_allowed');

  res = await api(`/api/tree?branch=${encodeURIComponent(REDESIGN)}`);
  const t = await body(res);
  assert.equal(res.status, 200);
  assert.deepEqual(t.roots, { posts: true, projects: true, archive: true });
  assert.equal(t.production, false);
  assert.match(t.head, /^[0-9a-f]{40}$/);
  assert.ok(t.series && t.series.path === 'src/content/series.json');
  const paths = t.files.map((f) => f.path);
  assert.ok(paths.includes('src/content/posts/first-post.md'));
  assert.ok(paths.includes('src/content/archive/algorithms/04-dp/01-foundations/figures/manhattan.html'));
  assert.ok(!paths.some((p) => p.startsWith('src/pages') || p === 'astro.config.mjs' || p.startsWith('.github')));

  const main = await body(await api('/api/tree?branch=main'));
  assert.equal(main.production, true);
  assert.deepEqual(main.roots, { posts: false, projects: true, archive: false });
});

test('tree: 허용 목록에 있지만 원격에 없는 브랜치', async () => {
  const { api } = await authed({ env: { ALLOWED_BRANCHES: `main,${REDESIGN},admin-test` } });
  const res = await api('/api/tree?branch=admin-test');
  assert.equal(res.status, 404);
  assert.equal((await body(res)).error.code, 'branch_not_found');
});

test('meta: frontmatter 앞부분만, 최대 40개, 허용 경로만', async () => {
  const { api } = await authed();
  const send = (paths, ref) => api('/api/meta', { method: 'POST', body: { branch: REDESIGN, paths, ref } });
  let res = await send(['src/content/posts/first-post.md', 'src/content/archive/site-log/_course.json', 'src/content/series.json', 'src/content/posts/nope.md']);
  assert.equal(res.status, 200);
  const data = await body(res);
  assert.match(data.items[0].head, /^---\ntitle: '첫 글/);
  assert.ok(data.items[0].head.includes('draft: true'));
  assert.ok(data.items[1].head.includes('사이트 기록'));
  assert.equal(data.items[3].error, 'not_found');

  assert.equal((await send(Array.from({ length: 41 }, (_, i) => `src/content/posts/p${i}.md`))).status, 400);
  assert.equal((await send(['src/pages/index.astro'])).status, 403);
  assert.equal((await send(['src/content/posts/../../pages/index.astro'])).status, 400);
  assert.equal((await send(['src/content/posts/with-images/figures/a.png'])).status, 415);
  assert.equal((await send(['src/content/posts/a.md', 'src/content/posts/a.md'])).status, 400);
});

test('file: base64 본문과 blob sha, 허용되지 않은 파일은 거부', async () => {
  const { api } = await authed();
  const res = await api(`/api/file?branch=${encodeURIComponent(REDESIGN)}&path=src/content/posts/first-post.md`);
  const f = await body(res);
  assert.equal(res.status, 200);
  assert.equal(Buffer.from(f.content, 'base64').toString('utf8'), POST_MD);
  assert.equal(f.sha, gitSha(POST_MD));

  for (const [path, status] of [
    ['astro.config.mjs', 403],
    ['.github/workflows/deploy.yml', 400],
    ['src/content/posts/with-images/figures/a.png', 415],
    ['src/content/projects/himari/himari-slides.html', 415],
    ['src/content//posts/x.md', 400],
    ['/etc/passwd', 400],
    ['src/content/posts/%2e%2e/x.md', 200 /* 글자 그대로의 파일 이름 → 없음 */],
  ]) {
    const r = await api(`/api/file?branch=${encodeURIComponent(REDESIGN)}&path=${encodeURIComponent(path)}`);
    if (status === 200) assert.equal(r.status, 404, path);
    else assert.equal(r.status, status, path);
  }
});

test('raw: 그림만, 안전한 헤더와 함께', async () => {
  const { api } = await authed();
  const res = await api(`/api/raw?branch=${encodeURIComponent(REDESIGN)}&path=src/content/posts/with-images/figures/a.png`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Content-Type'), 'image/png');
  assert.match(res.headers.get('Content-Security-Policy'), /sandbox/);
  assert.equal(Buffer.from(await res.arrayBuffer()).toString('base64'), PNG_B64);
  const svg = await api(`/api/raw?branch=${encodeURIComponent(REDESIGN)}&path=src/content/archive/algorithms/04-dp/01-foundations/figures/diagram.svg`);
  assert.equal(svg.headers.get('Content-Type'), 'image/svg+xml');
  const md = await api(`/api/raw?branch=${encodeURIComponent(REDESIGN)}&path=src/content/posts/first-post.md`);
  assert.equal(md.status, 415);
});

/* ------------------------------------------------------------ 업로드 */
test('blob: 실제 그림 형식 확인, 크기 제한, 영수증 발급', async () => {
  const { api } = await authed({ env: { MAX_IMAGE_MB: '1' } });
  const up = (raw, type = 'text/plain') => api('/api/blob', { method: 'POST', raw, headers: { 'Content-Type': type } });
  const ok = await up(PNG_B64);
  const data = await body(ok);
  assert.equal(ok.status, 200);
  assert.equal(data.mime, 'image/png');
  assert.match(data.receipt, /^v1\./);
  assert.equal((await up(Buffer.from('<svg onload=alert(1)>').toString('base64'))).status, 415);
  assert.equal((await up(Buffer.from('hello world, not an image').toString('base64'))).status, 415);
  assert.equal((await up(PNG_B64, 'application/json')).status, 415);
  assert.equal((await up(PNG_B64.slice(0, 40) + '"x\\' + 'A'.repeat(20))).status, 400);
  const big = 'iVBORw0KGgo' + 'A'.repeat(Math.ceil((1.2 * 1024 * 1024) / 3) * 4 - 11);
  assert.equal((await up(big)).status, 413);
});

/* ------------------------------------------------------------ 커밋 */
test('새 글 만들기: 한 커밋, 정확한 sha, 부모는 이전 끝', async () => {
  const { commit, gh } = await authed();
  const before = gh.head(REDESIGN);
  const content = "---\ntitle: '새 글'\ndate: 2026-12-21\ndraft: true\n---\n\n본문\n";
  const res = await commit({
    branch: REDESIGN,
    message: '초안 저장: 새 글',
    changes: [{ path: 'src/content/posts/new-post/index.md', op: 'put', content, expectedSha: null }],
  });
  const data = await body(res);
  assert.equal(res.status, 200, JSON.stringify(data));
  assert.equal(gh.readFile(REDESIGN, 'src/content/posts/new-post/index.md').toString('utf8'), content);
  assert.equal(data.files['src/content/posts/new-post/index.md'], gitSha(content));
  assert.equal(data.head, gh.head(REDESIGN));
  assert.deepEqual(gh.commitParents(data.head), [before]);
  assert.equal(gh.commitMessage(data.head), '초안 저장: 새 글');
  assert.equal(data.production, false);
});

test('운영 브랜치는 확인 플래그 없이는 쓰지 않는다', async () => {
  const { commit, gh } = await authed();
  const before = gh.head('main');
  const change = { path: 'src/content/projects/himari/notes.md', op: 'put', content: '---\ntitle: x\n---\n', expectedSha: null };
  let res = await commit({ branch: 'main', changes: [change] });
  assert.equal(res.status, 428);
  assert.equal(gh.head('main'), before);
  res = await commit({ branch: 'main', confirmProduction: 'yes', changes: [change] });
  assert.equal(res.status, 428);
  res = await commit({ branch: 'main', confirmProduction: true, changes: [change] });
  assert.equal(res.status, 200);
  assert.equal((await body(res)).production, true);
});

test('수정: 불러온 뒤 바뀐 파일은 409 충돌, 아무것도 쓰지 않음', async () => {
  const { commit, gh } = await authed();
  const path = 'src/content/posts/first-post.md';
  const loadedSha = fileSha(gh, REDESIGN, path);
  gh.externalCommit(REDESIGN, { [path]: POST_MD.replace('본문입니다.', '다른 곳에서 고침') });
  const head = gh.head(REDESIGN);
  const res = await commit({ branch: REDESIGN, changes: [{ path, op: 'put', content: POST_MD + '\n내 수정', expectedSha: loadedSha }] });
  const data = await body(res);
  assert.equal(res.status, 409);
  assert.equal(data.error.code, 'conflict');
  assert.equal(data.error.conflicts[0].reason, 'modified');
  assert.equal(data.error.conflicts[0].currentSha, fileSha(gh, REDESIGN, path));
  assert.equal(gh.head(REDESIGN), head);
  // 최신 sha로 다시 보내면(사용자가 덮어쓰기를 고른 경우) 저장된다
  const retry = await commit({ branch: REDESIGN, changes: [{ path, op: 'put', content: 'mine', expectedSha: data.error.conflicts[0].currentSha }] });
  assert.equal(retry.status, 200);
});

test('새 파일인데 이미 있으면 409, 지운 파일 수정도 409', async () => {
  const { commit, gh } = await authed();
  let res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/first-post.md', op: 'put', content: 'x', expectedSha: null }] });
  assert.equal((await body(res)).error.conflicts[0].reason, 'exists');
  res = await commit({
    branch: REDESIGN,
    changes: [{ path: 'src/content/posts/first-post.md/index.md', op: 'put', content: 'x', expectedSha: null }],
  });
  assert.equal((await body(res)).error.conflicts[0].reason, 'parent_is_file');
  res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/with-images', op: 'put', content: 'x', expectedSha: null }] });
  assert.equal(res.status, 403); // 확장자 없음 → 관리자에서 바꿀 수 없는 첨부로 분류
  const sha = fileSha(gh, REDESIGN, 'src/content/posts/first-post.md');
  gh.externalCommit(REDESIGN, { 'src/content/posts/first-post.md': null });
  res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/first-post.md', op: 'put', content: 'x', expectedSha: sha }] });
  assert.equal((await body(res)).error.conflicts[0].reason, 'deleted');
});

test('삭제: sha가 맞을 때만, 첨부는 남김', async () => {
  const { commit, gh } = await authed();
  const path = 'src/content/posts/with-images/index.md';
  let res = await commit({ branch: REDESIGN, changes: [{ path, op: 'delete' }] });
  assert.equal(res.status, 400);
  res = await commit({ branch: REDESIGN, changes: [{ path, op: 'delete', expectedSha: '0'.repeat(40) }] });
  assert.equal(res.status, 409);
  res = await commit({ branch: REDESIGN, message: '글 삭제', changes: [{ path, op: 'delete', expectedSha: fileSha(gh, REDESIGN, path) }] });
  assert.equal(res.status, 200);
  assert.equal(gh.readFile(REDESIGN, path), undefined);
  assert.ok(gh.readFile(REDESIGN, 'src/content/posts/with-images/figures/a.png'));
  // 이미 지운 파일을 또 지우면 409
  res = await commit({ branch: REDESIGN, changes: [{ path, op: 'delete', expectedSha: '1'.repeat(40) }] });
  assert.equal((await body(res)).error.conflicts[0].reason, 'deleted');
});

test('MDX: 기존 파일 수정은 되고 새로 만들기는 금지', async () => {
  const { commit, gh } = await authed();
  const path = 'src/content/projects/himari/index.mdx';
  const sha = fileSha(gh, REDESIGN, path);
  const next = gh.readFile(REDESIGN, path).toString('utf8').replace("title: 'Himari'", "title: 'Himari 2'");
  let res = await commit({ branch: REDESIGN, changes: [{ path, op: 'put', content: next, expectedSha: sha }] });
  assert.equal(res.status, 200);
  assert.ok(gh.readFile(REDESIGN, path).toString('utf8').includes('<WebSlideDeck client:visible'));
  res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/evil.mdx', op: 'put', content: 'export const x = 1', expectedSha: null }] });
  assert.equal(res.status, 403);
  assert.equal((await body(res)).error.code, 'mdx_create_forbidden');
});

test('경로·파일 종류: 콘텐츠 폴더 밖, 상위 이동, 읽기 전용 파일은 쓸 수 없다', async () => {
  const { commit, gh } = await authed();
  const head = gh.head(REDESIGN);
  const cases = [
    ['astro.config.mjs', 403],
    ['.github/workflows/deploy.yml', 400],
    ['src/pages/admin/index.astro', 403],
    ['src/content/series.json', 403],
    ['src/content/posts/../../pages/x.md', 400],
    ['src/content/posts/./x.md', 400],
    ['src/content/posts\\x.md', 400],
    ['src/content/posts/x.md\u0000.png', 400],
    ['src/content/posts/.hidden.md', 400],
    ['src/content/projects/himari/himari-slides.html', 403],
    ['src/content/archive/algorithms/04-dp/01-foundations/figures/new.svg', 403],
    ['src/content/posts/script.js', 403],
    ['src/content/postsx/a.md', 403],
    ['src/content/posts/', 400],
  ];
  for (const [path, status] of cases) {
    const res = await commit({ branch: REDESIGN, changes: [{ path, op: 'put', content: 'x', expectedSha: null }] });
    assert.equal(res.status, status, path);
  }
  assert.equal(gh.head(REDESIGN), head);
});

test('그림: 영수증으로만, 확장자는 실제 형식과 같아야 함, 글과 한 커밋', async () => {
  const { api, commit, gh, env } = await authed();
  const up = await body(await api('/api/blob', { method: 'POST', raw: PNG_B64, headers: { 'Content-Type': 'text/plain' } }));
  const before = gh.head(REDESIGN);
  let res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/x/figures/a.jpg', op: 'put', receipt: up.receipt, expectedSha: null }] });
  assert.equal((await body(res)).error.code, 'ext_mismatch');
  res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/x/figures/a.png', op: 'put', content: 'not image', expectedSha: null }] });
  assert.equal(res.status, 400);
  res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/x/figures/a.png', op: 'put', receipt: up.receipt.slice(0, -2) + 'xx', expectedSha: null }] });
  assert.equal((await body(res)).error.code, 'bad_receipt');
  assert.equal(gh.head(REDESIGN), before);

  const md = '---\ntitle: 그림\ndate: 2026-12-21\n---\n\n![설명](./figures/a.png)\n';
  res = await commit({
    branch: REDESIGN,
    message: '글 발행: 그림',
    changes: [
      { path: 'src/content/posts/x/index.md', op: 'put', content: md, expectedSha: null },
      { path: 'src/content/posts/x/figures/a.png', op: 'put', receipt: up.receipt, expectedSha: null },
    ],
  });
  const data = await body(res);
  assert.equal(res.status, 200, JSON.stringify(data));
  assert.deepEqual(gh.commitParents(data.head), [before]);
  assert.equal(gh.readFile(REDESIGN, 'src/content/posts/x/figures/a.png').toString('base64'), PNG_B64);
  assert.equal(data.files['src/content/posts/x/figures/a.png'], up.sha);
  assert.ok(env);
});

test('아카이브 폴더 정보(JSON)는 올바른 JSON 객체만', async () => {
  const { commit } = await authed();
  let res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/archive/new-course/_course.json', op: 'put', content: '{bad', expectedSha: null }] });
  assert.equal(res.status, 422);
  res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/_course.json', op: 'put', content: '{}', expectedSha: null }] });
  assert.equal(res.status, 403);
  res = await commit({
    branch: REDESIGN,
    changes: [
      { path: 'src/content/archive/new-course/_course.json', op: 'put', content: '{\n  "title": "새 과목"\n}\n', expectedSha: null },
      { path: 'src/content/archive/new-course/intro.md', op: 'put', content: '---\ntitle: 소개\n---\n', expectedSha: null },
    ],
  });
  assert.equal(res.status, 200);
});

test('그 사이 다른 파일 커밋이 끼어들면 새 끝에서 다시 시도해 둘 다 남긴다', async () => {
  const { commit, gh } = await authed();
  let once = true;
  gh.hooks.beforeRefUpdate = (branch) => {
    if (once) {
      once = false;
      gh.externalCommit(branch, { 'src/content/posts/other.md': '---\ntitle: other\n---\n' });
    }
  };
  const res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/mine.md', op: 'put', content: '---\ntitle: mine\n---\n', expectedSha: null }] });
  assert.equal(res.status, 200);
  assert.ok(gh.readFile(REDESIGN, 'src/content/posts/other.md'));
  assert.ok(gh.readFile(REDESIGN, 'src/content/posts/mine.md'));
});

test('끼어든 커밋이 같은 파일을 바꿨다면 409', async () => {
  const { commit, gh } = await authed();
  const path = 'src/content/posts/first-post.md';
  const sha = fileSha(gh, REDESIGN, path);
  let once = true;
  gh.hooks.beforeRefUpdate = (branch) => {
    if (once) {
      once = false;
      gh.externalCommit(branch, { [path]: 'someone else' });
    }
  };
  const res = await commit({ branch: REDESIGN, changes: [{ path, op: 'put', content: 'mine', expectedSha: sha }] });
  assert.equal(res.status, 409);
  assert.equal(gh.readFile(REDESIGN, path).toString(), 'someone else');
});

test('내용이 그대로면 커밋하지 않음 (noop)', async () => {
  const { commit, gh } = await authed();
  const path = 'src/content/posts/first-post.md';
  const head = gh.head(REDESIGN);
  const res = await commit({ branch: REDESIGN, changes: [{ path, op: 'put', content: POST_MD, expectedSha: fileSha(gh, REDESIGN, path) }] });
  assert.equal((await body(res)).noop, true);
  assert.equal(gh.head(REDESIGN), head);
});

test('CRLF·BOM 등 내용은 바이트 그대로 저장', async () => {
  const { commit, gh } = await authed();
  const content = '﻿---\r\ntitle: crlf\r\n---\r\n\r\n본문\r\n';
  const res = await commit({ branch: REDESIGN, changes: [{ path: 'src/content/posts/crlf.md', op: 'put', content, expectedSha: null }] });
  const data = await body(res);
  assert.equal(gh.readFile(REDESIGN, 'src/content/posts/crlf.md').toString('utf8'), content);
  assert.equal(data.files['src/content/posts/crlf.md'], gitSha(content));
});

test('요청 형식 검증: Content-Type, 크기, 중복, 개수, 메시지 정리', async () => {
  const { api, commit, gh } = await authed();
  let res = await api('/api/commit', { method: 'POST', raw: '{}', headers: { 'Content-Type': 'text/plain' } });
  assert.equal(res.status, 415);
  res = await api('/api/commit', { method: 'POST', raw: 'x'.repeat(4 * 1024 * 1024), headers: { 'Content-Type': 'application/json' } });
  assert.equal(res.status, 413);
  const c = { path: 'src/content/posts/a.md', op: 'put', content: 'x', expectedSha: null };
  assert.equal((await commit({ branch: REDESIGN, changes: [c, c] })).status, 400);
  assert.equal((await commit({ branch: REDESIGN, changes: Array.from({ length: 21 }, (_, i) => ({ ...c, path: `src/content/posts/a${i}.md` })) })).status, 400);
  assert.equal((await commit({ branch: REDESIGN, changes: [] })).status, 400);
  res = await commit({ branch: REDESIGN, message: '제목\u0000\u001b[31m 빨강\r\n둘째 줄', changes: [c] });
  const data = await body(res);
  assert.equal(gh.commitMessage(data.head), '제목[31m 빨강\n둘째 줄');
});

test('GitHub 오류 변환: 사용 한도·서버 오류', async () => {
  const { api, gh } = await authed();
  gh.failNext('GET', /\/git\/ref\//, 403, { headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1893456000' } });
  let res = await api(`/api/tree?branch=${encodeURIComponent(REDESIGN)}`);
  let data = await body(res);
  assert.equal(res.status, 429);
  assert.equal(data.error.code, 'rate_limited');
  assert.equal(data.error.resetAt, '2030-01-01T00:00:00.000Z');
  gh.failNext('GET', /\/git\/ref\//, 502);
  res = await api(`/api/tree?branch=${encodeURIComponent(REDESIGN)}`);
  assert.equal(res.status, 502);
  gh.failNext('GET', /\/git\/ref\//, 403, { body: { message: 'Resource not accessible by integration' } });
  res = await api(`/api/tree?branch=${encodeURIComponent(REDESIGN)}`);
  data = await body(res);
  assert.equal(data.error.code, 'github_forbidden');
  // 오류 응답에도 CORS 헤더가 있어 화면이 내용을 읽을 수 있다
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://jihunmoon04.github.io');
});

test('모의 GitHub는 다른 주소로의 요청을 막는다 (실제 네트워크 차단 확인)', async () => {
  const { gh } = setup();
  await assert.rejects(() => gh.fetch('https://example.com/'), /예상하지 못한 외부 요청/);
});
