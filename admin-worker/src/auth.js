/**
 * 로그인 흐름 (쿠키 없는 세션)
 *
 *  관리자 화면(github.io)                 Worker(workers.dev)                 GitHub
 *  1. verifier 생성, sessionStorage 보관
 *     /auth/login?origin&challenge ───▶  state·PKCE 생성, state 쿠키(1st-party,
 *                                        Lax, 10분) 저장 후 GitHub로 ─────────▶ 사용자 승인
 *                                     ◀── /auth/callback?code&state ◀────────
 *                                        state 확인 → 코드 교환(+PKCE) → /user
 *                                        소유자 ID가 아니면 토큰 폐기·거절
 *  2. ◀── {origin}/admin/#handoff=…       (암호화된 인계값, 2분, challenge에 묶임)
 *  3. POST /auth/exchange {handoff, verifier}
 *                                ───▶    sha256(verifier)==challenge 확인
 *     ◀── { token }                      세션 토큰 = AES-GCM으로 암호화한 {소유자, GitHub 토큰, 만료}
 *  4. 이후 API는 Authorization: Bearer 토큰 (브라우저는 GitHub 토큰 원문을 보지 못함)
 *
 * github.io와 workers.dev는 서로 다른 사이트라서, Worker 쿠키를 관리자 화면의 fetch에 싣는 방식은
 * Safari·Firefox·Brave 등의 타사 쿠키 차단에 막힌다. 그래서 세션은 쿠키 대신 Bearer 토큰으로 주고받는다.
 * state 쿠키는 GitHub에서 Worker로 돌아오는 최상위 이동(1st-party)에서만 쓰이므로 차단 대상이 아니다.
 */
import { ApiError, json, readJson, redirect } from './http.js';
import { randomToken, seal, sha256b64url, timingSafeEqual, unseal } from './crypto.js';
import { GITHUB_API, GITHUB_WEB } from './github.js';

const STATE_COOKIE = '__Host-admin_oauth';
const STATE_TTL = 10 * 60 * 1000;
const HANDOFF_TTL = 2 * 60 * 1000;
const B64URL_43 = /^[A-Za-z0-9_-]{43}$/;

const P_STATE = 'oauth-state';
const P_HANDOFF = 'handoff';
const P_SESSION = 'session';

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

const stateCookie = (value, maxAge) =>
  `${STATE_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const clearStateCookie = () => stateCookie('', 0);

function adminUrl(config, origin, hash) {
  return `${origin}${config.adminPath}#${hash}`;
}

/** 로그인 결과를 관리자 화면으로 돌려보낼 때 쓰는 오류 이름 (화면이 한국어로 풀어 보여줌) */
function backWithError(config, origin, code) {
  return redirect(adminUrl(config, origin || config.adminOrigin, `error=${encodeURIComponent(code)}`), {
    'Set-Cookie': clearStateCookie(),
  });
}

/** GET /auth/login?origin=…&challenge=… */
export async function login(request, config, deps) {
  const url = new URL(request.url);
  const origin = url.searchParams.get('origin') || '';
  const challenge = url.searchParams.get('challenge') || '';
  if (!config.origins.includes(origin)) {
    throw new ApiError(400, 'origin_not_allowed', '등록되지 않은 관리자 화면 주소에서 로그인을 시작했습니다.');
  }
  if (!B64URL_43.test(challenge)) throw new ApiError(400, 'bad_challenge', '로그인 요청 형식이 틀렸습니다. 관리자 화면에서 다시 시작하세요.');

  const state = randomToken(32);
  const pkceVerifier = randomToken(48);
  const sealed = await seal(config.sessionSecret, P_STATE, {
    state,
    pv: pkceVerifier,
    origin,
    ch: challenge,
    exp: Date.now() + STATE_TTL,
  });

  const auth = new URL(`${deps.githubWeb ?? GITHUB_WEB}/login/oauth/authorize`);
  auth.searchParams.set('client_id', config.clientId);
  auth.searchParams.set('redirect_uri', `${url.origin}/auth/callback`);
  auth.searchParams.set('scope', config.scope);
  auth.searchParams.set('state', state);
  auth.searchParams.set('allow_signup', 'false');
  auth.searchParams.set('code_challenge', await sha256b64url(pkceVerifier));
  auth.searchParams.set('code_challenge_method', 'S256');
  if (config.ownerLogin) auth.searchParams.set('login', config.ownerLogin);

  return redirect(auth.toString(), { 'Set-Cookie': stateCookie(sealed, STATE_TTL / 1000) });
}

async function revokeGithubToken(config, deps, token) {
  try {
    const res = await deps.fetch(`${deps.githubApi ?? GITHUB_API}/applications/${encodeURIComponent(config.clientId)}/token`, {
      method: 'DELETE',
      headers: {
        Authorization: `Basic ${btoa(`${config.clientId}:${config.clientSecret}`)}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'jihun-admin-worker',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ access_token: token }),
    });
    return res.status === 204 || res.ok;
  } catch {
    return false;
  }
}

/** GET /auth/callback?code=…&state=… */
export async function callback(request, config, deps) {
  const url = new URL(request.url);
  const saved = await unseal(config.sessionSecret, P_STATE, readCookie(request, STATE_COOKIE) || '');
  // 쿠키가 없거나 만료됐으면 어느 화면에서 시작했는지 모르므로 기본 주소로 돌려보냄
  if (!saved) return backWithError(config, null, 'state_expired');
  const origin = config.origins.includes(saved.origin) ? saved.origin : config.adminOrigin;

  const state = url.searchParams.get('state') || '';
  if (!timingSafeEqual(state, saved.state)) return backWithError(config, origin, 'state_mismatch');
  if (url.searchParams.get('error')) return backWithError(config, origin, 'access_denied');
  const code = url.searchParams.get('code') || '';
  if (!code || code.length > 200) return backWithError(config, origin, 'no_code');

  // 코드 → GitHub 토큰 (client secret과 PKCE verifier는 서버에서만)
  let tokenData;
  try {
    const res = await deps.fetch(`${deps.githubWeb ?? GITHUB_WEB}/login/oauth/access_token`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'jihun-admin-worker' },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: `${url.origin}/auth/callback`,
        code_verifier: saved.pv,
      }),
    });
    tokenData = res.ok ? await res.json() : null;
  } catch {
    tokenData = null;
  }
  const ghToken = tokenData?.access_token;
  if (typeof ghToken !== 'string' || !ghToken) return backWithError(config, origin, 'token_exchange_failed');

  const granted = String(tokenData.scope || '')
    .split(/[,\s]+/)
    .filter(Boolean);
  const enough = config.scope === 'repo' ? granted.includes('repo') : granted.includes('public_repo') || granted.includes('repo');
  if (!enough) {
    await revokeGithubToken(config, deps, ghToken);
    return backWithError(config, origin, 'scope_missing');
  }

  let user;
  try {
    const res = await deps.fetch(`${deps.githubApi ?? GITHUB_API}/user`, {
      headers: {
        Authorization: `Bearer ${ghToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'jihun-admin-worker',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    user = res.ok ? await res.json() : null;
  } catch {
    user = null;
  }
  if (!user || user.id === undefined) {
    await revokeGithubToken(config, deps, ghToken);
    return backWithError(config, origin, 'user_lookup_failed');
  }
  // 로그인 이름은 바뀔 수 있으므로 변하지 않는 숫자 ID로만 판단
  if (String(user.id) !== config.ownerId) {
    await revokeGithubToken(config, deps, ghToken);
    return backWithError(config, origin, 'not_owner');
  }

  const now = Date.now();
  const session = {
    uid: String(user.id),
    login: String(user.login || ''),
    avatar: typeof user.avatar_url === 'string' && user.avatar_url.startsWith('https://') ? user.avatar_url : '',
    gt: ghToken,
    o: origin,
    sid: randomToken(12),
    iat: now,
    exp: now + config.sessionTtlMs,
  };
  const handoff = await seal(config.sessionSecret, P_HANDOFF, { ch: saved.ch, o: origin, s: session, exp: now + HANDOFF_TTL });
  return redirect(adminUrl(config, origin, `handoff=${handoff}`), { 'Set-Cookie': clearStateCookie() });
}

/** POST /auth/exchange {handoff, verifier} — 로그인을 시작한 바로 그 탭만 세션을 받는다 */
export async function exchange(request, config, origin) {
  const body = await readJson(request, 16 * 1024);
  const verifier = typeof body.verifier === 'string' ? body.verifier : '';
  if (!/^[A-Za-z0-9_-]{43,128}$/.test(verifier)) throw new ApiError(400, 'bad_verifier', '로그인 확인값이 없습니다. 다시 로그인하세요.');
  const h = await unseal(config.sessionSecret, P_HANDOFF, typeof body.handoff === 'string' ? body.handoff : '');
  if (!h) throw new ApiError(401, 'handoff_invalid', '로그인 인계값이 만료되었거나 올바르지 않습니다. 다시 로그인하세요.');
  if (h.o !== origin) throw new ApiError(403, 'origin_mismatch', '로그인을 시작한 화면과 주소가 다릅니다.');
  if (!timingSafeEqual(await sha256b64url(verifier), h.ch)) {
    throw new ApiError(401, 'handoff_invalid', '이 탭에서 시작한 로그인이 아닙니다. 다시 로그인하세요.');
  }
  if (h.s.uid !== config.ownerId) throw new ApiError(403, 'not_owner', '소유자 계정만 사용할 수 있습니다.');
  const token = await seal(config.sessionSecret, P_SESSION, h.s);
  return json({ token, expiresAt: new Date(h.s.exp).toISOString(), user: publicUser(h.s) });
}

export const publicUser = (s) => ({ id: s.uid, login: s.login, avatar: s.avatar });

/** API 요청의 세션 확인. 실패하면 401/403 */
export async function requireSession(request, config, origin) {
  const header = request.headers.get('Authorization') || '';
  const m = /^Bearer ([A-Za-z0-9._-]{10,8192})$/.exec(header);
  if (!m) throw new ApiError(401, 'no_session', '로그인이 필요합니다.');
  const s = await unseal(config.sessionSecret, P_SESSION, m[1]);
  if (!s) throw new ApiError(401, 'session_expired', '세션이 만료되었거나 올바르지 않습니다. 다시 로그인하세요.');
  if (s.uid !== config.ownerId) throw new ApiError(403, 'not_owner', '소유자 계정만 사용할 수 있습니다.');
  if (s.o !== origin) throw new ApiError(403, 'origin_mismatch', '세션을 만든 관리자 화면 주소와 다릅니다.');
  if (typeof s.gt !== 'string' || !s.gt) throw new ApiError(401, 'session_expired', '세션이 올바르지 않습니다. 다시 로그인하세요.');
  return s;
}

/** POST /auth/logout — GitHub 토큰을 GitHub에서 폐기해 이 세션을 완전히 무효로 만든다 */
export async function logout(request, config, origin, deps) {
  const s = await requireSession(request, config, origin);
  const revoked = await revokeGithubToken(config, deps, s.gt);
  return json({ ok: true, revoked });
}
