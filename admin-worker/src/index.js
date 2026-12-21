/**
 * Cloudflare Worker 진입점 — 관리자 화면(/admin/)용 GitHub 중계.
 * 설정과 비밀값은 wrangler.toml [vars]와 `wrangler secret put`으로 넣는다 (README 참고).
 */
import { createApp } from './app.js';

const app = createApp();

export default {
  fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
};
