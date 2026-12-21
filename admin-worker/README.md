# jihun-admin-worker

사이트 관리자 화면(`/admin/`)이 쓰는 Cloudflare Worker입니다. GitHub OAuth 로그인과, 허용된 저장소·브랜치·경로에 대한 커밋을 대신 해 줍니다.
별도 DB·상시 서버 없이 무료 플랜 `workers.dev`에서 돌아갑니다.

- 처음 연결·배포·운영 점검: [`../docs/admin-setup.md`](../docs/admin-setup.md)
- 테스트 (의존성 없음, Node 20+): `npm test`
- 계정 없이 로컬 모의 실행: `npm run mock` → 다른 터미널에서 저장소 루트의 `npm run dev` → <http://localhost:4321/admin/>
- 배포: `npm run deploy` (= `npx wrangler@4 deploy`)

| 파일 | 하는 일 |
| --- | --- |
| `src/index.js` | Worker 진입점 |
| `src/app.js` | 라우터, Origin 확인·CORS |
| `src/auth.js` | OAuth(state 쿠키·PKCE) → 소유자 확인 → 암호화 세션(Bearer) |
| `src/api.js` | 목록·읽기·그림 업로드·커밋(충돌 확인, fast-forward) |
| `src/paths.js` | 경로·파일 종류 허용 목록 |
| `src/config.js` | 환경 변수 검증 |
| `src/crypto.js` | AES-GCM 봉인 토큰, git blob sha |
| `mock/mock-github.js` | 테스트·모의 서버용 가짜 GitHub (배포 번들에 포함되지 않음) |
| `scripts/dev-mock.mjs` | 로컬 모의 Worker 서버 |
