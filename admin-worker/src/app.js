/**
 * 라우터. deps로 fetch와 GitHub 주소를 주입할 수 있어 테스트·로컬 모의 서버에서 같은 코드를 쓴다
 * (배포된 Worker는 index.js에서 기본값만 쓰므로 모의 모드로 바뀔 길이 없다).
 */
import { ApiError, errorResponse, json, preflight, withCors } from './http.js';
import { configStatus, getConfig } from './config.js';
import * as auth from './auth.js';
import * as api from './api.js';

export const VERSION = '1.0.0';

/**
 * @param {{ fetch?: typeof fetch, githubApi?: string, githubWeb?: string, mock?: boolean }} [deps]
 */
export function createApp(deps = {}) {
  const d = { fetch: deps.fetch ?? ((...a) => fetch(...a)), githubApi: deps.githubApi, githubWeb: deps.githubWeb, mock: deps.mock };

  async function route(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

    // 공개: 상태 확인 (설정이 빠졌으면 이름만 알려줌, 값은 절대 안 보임)
    if (pathname === '/' || pathname === '/health') {
      if (method !== 'GET') throw new ApiError(405, 'method_not_allowed', '허용되지 않는 메서드입니다.');
      const status = configStatus(env);
      // 비밀 없는 상태 정보라 어디서든 읽을 수 있게 둔다 (설정 전 관리자 화면이 원인을 보여줄 수 있도록)
      return withCors(json({ ok: status.configured, service: 'jihun-admin-worker', version: VERSION, ...status, mock: d.mock === true }), '*');
    }

    const config = getConfig(env);

    // 최상위 이동(브라우저 주소창)으로 오는 로그인 단계
    if (pathname === '/auth/login' && method === 'GET') return auth.login(request, config, d);
    if (pathname === '/auth/callback' && method === 'GET') return auth.callback(request, config, d);

    // 여기부터는 관리자 화면의 fetch만: Origin이 정확히 일치해야 한다
    const isApi = pathname.startsWith('/api/') || pathname === '/auth/exchange' || pathname === '/auth/logout';
    if (!isApi) throw new ApiError(404, 'not_found', '없는 주소입니다.');

    const origin = request.headers.get('Origin') || '';
    if (!config.origins.includes(origin)) {
      throw new ApiError(403, 'origin_not_allowed', '허용되지 않은 출처(Origin)의 요청입니다.');
    }
    if (method === 'OPTIONS') return preflight(origin);

    const handled = await (async () => {
      if (pathname === '/auth/exchange' && method === 'POST') return auth.exchange(request, config, origin);
      if (pathname === '/auth/logout' && method === 'POST') return auth.logout(request, config, origin, d);

      const session = await auth.requireSession(request, config, origin);
      if (method === 'GET') {
        if (pathname === '/api/session') return api.sessionInfo(config, session, d);
        if (pathname === '/api/tree') return api.tree(url, config, session, d);
        if (pathname === '/api/file') return api.file(url, config, session, d);
        if (pathname === '/api/raw') return api.raw(url, config, session, d);
      }
      if (method === 'POST') {
        if (pathname === '/api/meta') return api.meta(request, config, session, d);
        if (pathname === '/api/blob') return api.blob(request, config, session, d);
        if (pathname === '/api/commit') return api.commit(request, config, session, d);
      }
      throw new ApiError(404, 'not_found', '없는 API입니다.');
    })().catch(errorResponse);

    return withCors(handled, origin);
  }

  return {
    async fetch(request, env) {
      try {
        return await route(request, env ?? {});
      } catch (err) {
        return errorResponse(err);
      }
    },
  };
}
