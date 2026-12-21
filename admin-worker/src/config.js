/**
 * 환경 설정 읽기·검증. 비밀값(GITHUB_CLIENT_SECRET, SESSION_SECRET)은 `wrangler secret put`으로만 넣고
 * wrangler.toml이나 저장소 파일에 적지 않는다. 검증 결과에는 값이 아니라 이름만 담는다.
 */
import { ApiError } from './http.js';

const BRANCH_RE = /^(?!.*\.\.)(?!.*\/\/)(?!\/)(?!.*\/$)(?!.*\.lock$)[A-Za-z0-9._/-]{1,100}$/;
const ORIGIN_RE = /^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?$/;

export const DEFAULTS = Object.freeze({
  productionBranch: 'main',
  adminPath: '/admin/',
  scope: 'public_repo',
  sessionTtlMinutes: 480,
  maxImageMb: 5,
});

const list = (v) =>
  String(v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

function intIn(v, def, min, max) {
  const n = Number.parseInt(String(v ?? ''), 10);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

const isLocalOrigin = (o) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);

/**
 * @returns {{ ok: true, config: Readonly<Config> } | { ok: false, problems: string[] }}
 *
 * @typedef {object} Config
 * @property {string} clientId
 * @property {string} clientSecret
 * @property {string} sessionSecret
 * @property {string} ownerId
 * @property {string} ownerLogin
 * @property {string} repo
 * @property {string[]} branches
 * @property {string} productionBranch
 * @property {string} defaultBranch
 * @property {string} adminOrigin
 * @property {string[]} origins
 * @property {string} adminPath
 * @property {string} scope
 * @property {number} sessionTtlMs
 * @property {number} maxImageBytes
 */
export function readConfig(env = {}) {
  const problems = [];
  const str = (k) => String(env[k] ?? '').trim();
  const need = (k, why) => {
    const v = str(k);
    if (!v) problems.push(`${k}${why ? ` (${why})` : ''} 없음`);
    return v;
  };

  const clientId = need('GITHUB_CLIENT_ID', 'GitHub OAuth App의 Client ID');
  const clientSecret = need('GITHUB_CLIENT_SECRET', 'secret으로 등록');
  const sessionSecret = need('SESSION_SECRET', 'secret으로 등록');
  if (sessionSecret && sessionSecret.length < 32) problems.push('SESSION_SECRET은 32자 이상이어야 함');

  const ownerId = need('OWNER_ID', 'GitHub 사용자 숫자 ID');
  if (ownerId && !/^\d{1,20}$/.test(ownerId)) problems.push('OWNER_ID는 숫자여야 함');
  const ownerLogin = str('OWNER_LOGIN');
  if (ownerLogin && !/^[A-Za-z0-9-]{1,39}$/.test(ownerLogin)) problems.push('OWNER_LOGIN 형식이 틀림');

  const repo = need('GITHUB_REPO', '소유자/저장소');
  if (repo && !/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(repo)) problems.push('GITHUB_REPO는 "소유자/저장소" 형식');

  const branches = list(env.ALLOWED_BRANCHES);
  if (!branches.length) problems.push('ALLOWED_BRANCHES 없음');
  for (const b of branches) if (!BRANCH_RE.test(b)) problems.push(`ALLOWED_BRANCHES의 "${b}" 형식이 틀림`);

  const productionBranch = str('PRODUCTION_BRANCH') || DEFAULTS.productionBranch;
  const defaultBranch = str('DEFAULT_BRANCH') || branches[0] || '';
  if (branches.length && !branches.includes(defaultBranch)) problems.push('DEFAULT_BRANCH가 ALLOWED_BRANCHES에 없음');

  const adminOrigin = need('ADMIN_ORIGIN', '예: https://jihunmoon04.github.io');
  if (adminOrigin && (!ORIGIN_RE.test(adminOrigin) || (!adminOrigin.startsWith('https://') && !isLocalOrigin(adminOrigin)))) {
    problems.push('ADMIN_ORIGIN은 끝에 / 없는 https 주소여야 함');
  }
  const devOrigins = list(env.DEV_ORIGINS);
  for (const o of devOrigins) {
    if (!ORIGIN_RE.test(o) || !(o.startsWith('https://') || isLocalOrigin(o))) problems.push(`DEV_ORIGINS의 "${o}" 형식이 틀림`);
  }

  const adminPath = str('ADMIN_PATH') || DEFAULTS.adminPath;
  if (!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(adminPath)) problems.push('ADMIN_PATH는 /로 시작하고 끝나야 함 (예: /admin/)');

  const scope = str('GITHUB_SCOPE') || DEFAULTS.scope;
  if (!['public_repo', 'repo'].includes(scope)) problems.push('GITHUB_SCOPE는 public_repo 또는 repo');

  if (problems.length) return { ok: false, problems };

  return {
    ok: true,
    config: Object.freeze({
      clientId,
      clientSecret,
      sessionSecret,
      ownerId,
      ownerLogin,
      repo,
      branches: Object.freeze(branches),
      productionBranch,
      defaultBranch,
      adminOrigin,
      origins: Object.freeze([adminOrigin, ...devOrigins]),
      adminPath,
      scope,
      sessionTtlMs: intIn(env.SESSION_TTL_MINUTES, DEFAULTS.sessionTtlMinutes, 5, 24 * 60) * 60 * 1000,
      maxImageBytes: intIn(env.MAX_IMAGE_MB, DEFAULTS.maxImageMb, 1, 20) * 1024 * 1024,
    }),
  };
}

const cache = new WeakMap();

/** 설정이 틀리면 500 (무엇이 빠졌는지 이름만) */
export function getConfig(env) {
  let r = cache.get(env);
  if (!r) {
    r = readConfig(env);
    cache.set(env, r);
  }
  if (!r.ok) {
    throw new ApiError(500, 'config_error', 'Worker 설정이 완전하지 않습니다. /health에서 빠진 항목을 확인하세요.');
  }
  return r.config;
}

export function configStatus(env) {
  const r = readConfig(env);
  return r.ok ? { configured: true, problems: [] } : { configured: false, problems: r.problems };
}

export function assertBranch(config, branch) {
  if (typeof branch !== 'string' || !config.branches.includes(branch)) {
    throw new ApiError(403, 'branch_not_allowed', `허용되지 않은 브랜치입니다. 허용: ${config.branches.join(', ')}`);
  }
  return branch;
}
