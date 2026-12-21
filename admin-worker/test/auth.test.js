import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, DEV, body, setup, withTimeShift } from './helpers.js';
import { randomToken, seal, sha256b64url } from '../src/crypto.js';

test('health: 설정이 빠지면 이름만 알려주고 비밀값은 내보내지 않는다', async () => {
  const { call, env } = setup({ env: { SESSION_SECRET: '', GITHUB_CLIENT_SECRET: '' } });
  const res = await call('/health', { origin: null });
  const data = await body(res);
  assert.equal(data.ok, false);
  assert.ok(data.problems.some((p) => p.includes('SESSION_SECRET')));
  assert.ok(data.problems.some((p) => p.includes('GITHUB_CLIENT_SECRET')));
  assert.ok(!JSON.stringify(data).includes(env.GITHUB_CLIENT_ID + 'x'));
  // 설정이 없으면 다른 주소는 500 config_error
  const api = await call('/api/session', { token: 'x'.repeat(20) });
  assert.equal(api.status, 500);
  assert.equal((await body(api)).error.code, 'config_error');
});

test('health: 정상 설정', async () => {
  const { call, env } = setup();
  const res = await call('/health', { origin: null });
  const data = await body(res);
  assert.equal(data.ok, true);
  const text = JSON.stringify(data);
  for (const secret of [env.SESSION_SECRET, env.GITHUB_CLIENT_SECRET]) assert.ok(!text.includes(secret));
});

test('config: 형식이 틀린 값은 거부', async () => {
  for (const bad of [
    { OWNER_ID: 'jihunmoon04' },
    { ADMIN_ORIGIN: 'https://jihunmoon04.github.io/' },
    { ADMIN_ORIGIN: 'http://jihunmoon04.github.io' },
    { ALLOWED_BRANCHES: 'main,../evil' },
    { DEFAULT_BRANCH: 'other' },
    { SESSION_SECRET: 'short' },
    { GITHUB_REPO: 'no-slash' },
    { GITHUB_SCOPE: 'admin:org' },
    { DEV_ORIGINS: 'http://evil.example' },
  ]) {
    const { call } = setup({ env: bad });
    const data = await body(await call('/health', { origin: null }));
    assert.equal(data.ok, false, JSON.stringify(bad));
  }
});

test('login: 허용되지 않은 화면 주소나 잘못된 challenge는 거부', async () => {
  const { call } = setup();
  const challenge = await sha256b64url('v');
  let res = await call(`/auth/login?origin=${encodeURIComponent('https://evil.example')}&challenge=${challenge}`, { origin: null });
  assert.equal(res.status, 400);
  assert.equal((await body(res)).error.code, 'origin_not_allowed');
  res = await call(`/auth/login?origin=${encodeURIComponent(ADMIN)}&challenge=short`, { origin: null });
  assert.equal(res.status, 400);
});

test('login: state 쿠키와 GitHub 승인 주소 (PKCE S256, 최소 scope, 고정 callback)', async () => {
  const { call, env } = setup();
  const challenge = await sha256b64url(randomToken());
  const res = await call(`/auth/login?origin=${encodeURIComponent(ADMIN)}&challenge=${challenge}`, { origin: null });
  assert.equal(res.status, 302);
  const cookie = res.headers.get('Set-Cookie');
  assert.match(cookie, /^__Host-admin_oauth=v1\./);
  for (const attr of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=600']) assert.ok(cookie.includes(attr), attr);
  assert.ok(!/Domain=/i.test(cookie));
  const loc = new URL(res.headers.get('Location'));
  assert.equal(loc.origin + loc.pathname, 'https://github.com/login/oauth/authorize');
  assert.equal(loc.searchParams.get('client_id'), env.GITHUB_CLIENT_ID);
  assert.equal(loc.searchParams.get('scope'), 'public_repo');
  assert.equal(loc.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(loc.searchParams.get('allow_signup'), 'false');
  assert.equal(loc.searchParams.get('redirect_uri'), 'https://jihun-admin.example.workers.dev/auth/callback');
  assert.match(loc.searchParams.get('state'), /^[A-Za-z0-9_-]{43}$/);
  // 브라우저의 challenge(인계용)와 GitHub PKCE challenge는 서로 다른 값
  assert.notEqual(loc.searchParams.get('code_challenge'), challenge);
});

test('소유자 로그인 → 세션 발급, 브라우저에 GitHub 토큰 원문이 가지 않음', async () => {
  const { login, call, gh } = setup();
  const r = await login();
  assert.ok(r.token, JSON.stringify(r));
  assert.equal(r.exchange.status, 200);
  assert.equal(r.exchange.headers.get('Access-Control-Allow-Origin'), ADMIN);
  assert.equal(r.data.user.login, 'jihunmoon04');
  assert.ok(new URL(r.location).href.startsWith(`${ADMIN}/admin/#handoff=`));
  // gho_ 토큰은 어디에도 평문으로 나오지 않는다
  for (const s of [r.location, r.token, JSON.stringify(r.data)]) assert.ok(!s.includes('gho_'), 'token leaked');
  assert.equal(gh.tokenCount(), 1);

  const me = await call('/api/session', { token: r.token });
  assert.equal(me.status, 200);
  const info = await body(me);
  assert.equal(info.repo, 'jihunmoon04/jihunmoon04.github.io');
  assert.deepEqual(
    info.branches.map((b) => [b.name, b.production]),
    [
      ['main', true],
      ['redesign/blog-portfolio', false],
    ]
  );
  assert.equal(info.defaultBranch, 'redesign/blog-portfolio');
});

test('다른 GitHub 계정은 거절하고 받은 토큰을 즉시 폐기', async () => {
  const { login, gh } = setup();
  const r = await login({ userKey: 'intruder' });
  assert.equal(r.error, 'not_owner');
  assert.equal(r.callback.headers.get('Set-Cookie').includes('Max-Age=0'), true);
  assert.equal(gh.tokenCount(), 0);
});

test('필요한 scope를 승인하지 않으면 거절·폐기', async () => {
  const { login, gh } = setup();
  const r = await login({ grantScope: 'read:user' });
  assert.equal(r.error, 'scope_missing');
  assert.equal(gh.tokenCount(), 0);
});

test('callback: state 불일치·쿠키 없음·승인 거부', async () => {
  const { call, gh } = setup();
  const challenge = await sha256b64url(randomToken());
  const start = await call(`/auth/login?origin=${encodeURIComponent(ADMIN)}&challenge=${challenge}`, { origin: null });
  const cookie = start.headers.get('Set-Cookie').split(';')[0];
  const state = new URL(start.headers.get('Location')).searchParams.get('state');
  const code = gh.authorize('owner');

  let res = await call(`/auth/callback?code=${code}&state=${state}x`, { origin: null, cookie });
  assert.match(res.headers.get('Location'), /#error=state_mismatch$/);
  res = await call(`/auth/callback?code=${code}&state=${state}`, { origin: null });
  assert.match(res.headers.get('Location'), /#error=state_expired$/);
  res = await call(`/auth/callback?error=access_denied&state=${state}`, { origin: null, cookie });
  assert.match(res.headers.get('Location'), /#error=access_denied$/);
  // 10분이 지난 state 쿠키
  res = await withTimeShift(11 * 60 * 1000, () => call(`/auth/callback?code=${code}&state=${state}`, { origin: null, cookie }));
  assert.match(res.headers.get('Location'), /#error=state_expired$/);
  assert.equal(gh.tokenCount(), 0);
});

test('exchange: 로그인을 시작한 탭의 verifier가 있어야 하고, 2분 뒤 만료', async () => {
  const { call, gh } = setup();
  const verifier = randomToken(32);
  const challenge = await sha256b64url(verifier);
  const start = await call(`/auth/login?origin=${encodeURIComponent(ADMIN)}&challenge=${challenge}`, { origin: null });
  const authUrl = new URL(start.headers.get('Location'));
  const code = gh.authorize('owner', { challenge: authUrl.searchParams.get('code_challenge') });
  const cb = await call(`/auth/callback?code=${code}&state=${authUrl.searchParams.get('state')}`, {
    origin: null,
    cookie: start.headers.get('Set-Cookie').split(';')[0],
  });
  const handoff = new URLSearchParams(new URL(cb.headers.get('Location')).hash.slice(1)).get('handoff');

  let res = await call('/auth/exchange', { method: 'POST', body: { handoff, verifier: randomToken(32) } });
  assert.equal(res.status, 401);
  res = await call('/auth/exchange', { method: 'POST', origin: DEV, body: { handoff, verifier } });
  assert.equal(res.status, 403);
  res = await call('/auth/exchange', { method: 'POST', origin: 'https://evil.example', body: { handoff, verifier } });
  assert.equal(res.status, 403);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);
  res = await withTimeShift(3 * 60 * 1000, () => call('/auth/exchange', { method: 'POST', body: { handoff, verifier } }));
  assert.equal(res.status, 401);
  res = await call('/auth/exchange', { method: 'POST', body: { handoff, verifier } });
  assert.equal(res.status, 200);
});

test('세션: 위조·다른 비밀키·만료·다른 화면 주소·소유자 변경은 거부', async () => {
  const { login, call, env } = setup();
  const { token } = await login();
  const tampered = token.slice(0, -3) + (token.endsWith('A') ? 'BBB' : 'AAA');
  assert.equal((await call('/api/session', { token: tampered })).status, 401);
  assert.equal((await call('/api/session')).status, 401);
  const forged = await seal('another-secret-another-secret-another-secret', 'session', {
    uid: '61738655', gt: 'gho_x', o: ADMIN, exp: Date.now() + 1e6,
  });
  assert.equal((await call('/api/session', { token: forged })).status, 401);
  // 다른 용도로 만든 토큰(업로드 영수증 키)은 세션으로 못 씀
  const wrongPurpose = await seal(env.SESSION_SECRET, 'blob-receipt', { uid: '61738655', gt: 'gho_x', o: ADMIN, exp: Date.now() + 1e6 });
  assert.equal((await call('/api/session', { token: wrongPurpose })).status, 401);
  const expired = await withTimeShift(9 * 60 * 60 * 1000, () => call('/api/session', { token }));
  assert.equal(expired.status, 401);
  assert.equal((await body(expired)).error.code, 'session_expired');
  const otherOrigin = await call('/api/session', { token, origin: DEV });
  assert.equal(otherOrigin.status, 403);
  // 같은 비밀키라도 OWNER_ID 설정이 바뀌면 예전 세션은 쓸 수 없다
  const { call: call2 } = setup({ env: { OWNER_ID: '1', SESSION_SECRET: env.SESSION_SECRET } });
  assert.equal((await call2('/api/session', { token })).status, 403);
});

test('CORS: 정확한 Origin만 허용, 와일드카드 없음', async () => {
  const { call, login } = setup();
  let res = await call('/api/tree', { method: 'OPTIONS' });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ADMIN);
  assert.equal(res.headers.get('Access-Control-Allow-Credentials'), null);
  assert.match(res.headers.get('Access-Control-Allow-Headers'), /Authorization/);
  res = await call('/api/tree', { method: 'OPTIONS', origin: 'https://jihunmoon04.github.io.evil.example' });
  assert.equal(res.status, 403);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);
  const { token } = await login();
  res = await call('/api/session', { token, origin: null });
  assert.equal(res.status, 403);
  res = await call('/api/session', { token, origin: 'null' });
  assert.equal(res.status, 403);
});

test('로그아웃은 GitHub 토큰을 폐기해 세션을 완전히 무효로 만든다', async () => {
  const { login, call, gh } = setup();
  const { token } = await login();
  const res = await call('/auth/logout', { method: 'POST', token });
  assert.deepEqual(await body(res), { ok: true, revoked: true });
  assert.equal(gh.tokenCount(), 0);
  const after = await call(`/api/tree?branch=main`, { token });
  assert.equal(after.status, 401);
  assert.equal((await body(after)).error.code, 'github_unauthorized');
});

test('개발용 화면 주소(DEV_ORIGINS)에서 시작한 로그인은 그 주소로만 돌아간다', async () => {
  const { login, call } = setup();
  const r = await login({ origin: DEV });
  assert.ok(r.location.startsWith(`${DEV}/admin/#handoff=`));
  assert.equal((await call('/api/session', { token: r.token, origin: DEV })).status, 200);
  assert.equal((await call('/api/session', { token: r.token, origin: ADMIN })).status, 403);
});
