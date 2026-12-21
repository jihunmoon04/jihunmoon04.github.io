# 관리자 화면 연결·운영 안내

사이트 안의 `/admin/`에서 글·프로젝트·아카이브를 쓰고 고치면, Cloudflare Worker가 GitHub에 커밋해 주는 구조입니다.
별도 DB·상시 서버·개인 도메인 없이 **GitHub Pages(정적 사이트) + Cloudflare Workers 무료 플랜(workers.dev) + GitHub OAuth App**만 씁니다.
배포는 지금처럼 `main`에 커밋되면 GitHub Actions가 합니다.

> 이 문서에는 비밀값을 적지 않습니다. Client Secret·세션 비밀키는 `wrangler secret put`으로만 넣고, 채팅·이슈·커밋에 붙여 넣지 마세요.

---

## 1. 한눈에 보기

```
브라우저 (https://jihunmoon04.github.io/admin/)
   │  ① GitHub로 로그인 (주소창 이동)
   ▼
Worker (https://jihun-admin.<계정>.workers.dev)  ── OAuth ──▶  GitHub
   │  ② 소유자(숫자 ID 61738655)인지 확인 → 암호화된 세션 발급
   │  ③ 이후 요청은 Authorization: Bearer <세션>  (쿠키 없음)
   ▼
GitHub API ── 허용된 저장소·브랜치·경로에만 커밋 ──▶ main이면 Actions가 사이트 재배포
```

| 위치 | 내용 |
| --- | --- |
| `src/pages/admin/index.astro` | 관리자 페이지 (검색 제외, 메뉴에 없음, 배포본에 CSP 적용) |
| `src/admin/` | 화면(React)과 로직: frontmatter 보존 편집, 미리보기, API 클라이언트 |
| `src/lib/site.ts` → `SITE.admin.apiUrl` | 화면이 부를 Worker 주소 (공개값) |
| `admin-worker/` | Worker 코드·설정(`wrangler.toml`)·테스트·로컬 모의 서버 |

### 할 수 있는 것

- 본인 계정만 로그인·로그아웃 (로그아웃하면 그 세션의 GitHub 권한도 폐기)
- 글·프로젝트·아카이브 목록, 새로 만들기, 수정, 이름을 입력해야 하는 확인 후 삭제
- 글과 프로젝트에는 **임시저장**(`draft: true`로 커밋, 사이트에 안 보임)과 **발행**(`draft: false`)이 있습니다.
- 제목·날짜·요약·태그·시리즈·배경·썸네일, 프로젝트(상태·기간·스택·링크·순서…), 노트(과목·주차·수정일…) 입력 칸
- 그림 업로드(PNG·JPEG·GIF·WebP·AVIF, 5MB 이하) → 글과 **한 커밋**으로 저장, 글 폴더의 `figures/`에 들어감
- 마크다운 원문 + 실시간 미리보기(사이트와 같은 GFM·한글 강조·KaTeX 수식·코드 구문 강조, 배경·밝기 테마)
- 기존 MDX·첨부 파일·중첩 폴더, 스키마에 없는 frontmatter 필드(예: `category`)와 주석·따옴표 모양을 그대로 보존 — 바꾼 줄만 바뀜
- 다른 곳에서 먼저 고친 경우 **충돌 감지** → 바뀐 줄 비교 → 덮어쓰기/최신본 받기 선택
- 저장하지 않은 편집은 브라우저에 자동 백업(새로고침·세션 만료에도 이어서 쓰기)

### 일부러 막아 둔 것

- `src/content/posts|projects|archive` 밖의 파일(설정, 페이지, 워크플로 등)은 읽지도 쓰지도 못함
- 새 `.mdx` 파일 만들기(코드 실행 위험) — 기존 MDX 수정만 가능, 미리보기에서도 컴포넌트·import는 실행하지 않음
- SVG 업로드(스크립트를 품을 수 있음), PDF·HTML·Java 등 첨부의 수정·삭제, `series.json` 수정 → 로컬에서 직접
- 운영 브랜치(`main`) 커밋은 화면에서 확인 체크를 해야 하고, Worker도 확인 플래그가 없으면 거절

---

## 2. 보안 설계 요약

- **소유자 확인**: GitHub 사용자 **숫자 ID**(`OWNER_ID`)로만 판단합니다(로그인 이름은 바뀔 수 있음). 다른 계정이 로그인하면 받은 토큰을 즉시 폐기하고 거절합니다.
- **OAuth 보호**: 로그인 시작 때 무작위 `state`와 PKCE(S256)를 만들어 암호화된 `__Host-` 쿠키(HttpOnly·Secure·SameSite=Lax, 10분)에 둡니다. 이 쿠키는 GitHub에서 Worker로 돌아오는 *최상위 이동*에만 쓰이므로 타사 쿠키 차단과 상관없습니다.
- **세션은 쿠키가 아니라 Bearer 토큰**: github.io와 workers.dev는 서로 다른 사이트라, Worker 쿠키를 관리자 화면의 fetch에 싣는 방식은 Safari·Firefox·Brave의 타사 쿠키 차단에 막힙니다. 그래서 세션은 `Authorization` 헤더로 보냅니다(CSRF로 자동 전송될 일이 없음).
- **로그인 인계 묶기**: GitHub에서 돌아올 때 주소의 `#handoff=`는 2분짜리 암호문이고, 로그인을 *시작한 그 탭*의 sessionStorage에 있는 확인값이 있어야 세션으로 바뀝니다. 주소가 기록에 남거나 유출돼도 쓸 수 없습니다.
- **GitHub 토큰은 Worker 밖으로 나가지 않음**: 세션 토큰은 `SESSION_SECRET`으로 AES-GCM 암호화한 값이라 브라우저는 GitHub 토큰 원문을 보지 못합니다. 세션은 로그인한 화면 주소(Origin)에 묶이고 기본 8시간 뒤 만료됩니다. 세션은 그 탭의 sessionStorage에만 있어 탭을 닫으면 사라집니다.
- **정확한 Origin만 허용**: CORS는 `ADMIN_ORIGIN`(과 잠깐 쓰는 `DEV_ORIGINS`)만 정확히 일치할 때 허용하고, 와일드카드·자격 증명(쿠키) 허용은 쓰지 않습니다. Origin이 다르면 Worker가 403으로 거절합니다.
- **최소 권한**: OAuth App으로 공개 저장소에 쓰려면 `public_repo`가 가장 좁은 범위입니다. 다만 이 범위는 *내 모든 공개 저장소*에 쓸 수 있는 권한이라, Worker가 저장소·브랜치·경로·파일 종류를 다시 제한하고 토큰을 브라우저에 주지 않는 방식으로 위험을 줄였습니다. 더 좁히고 싶다면 나중에 저장소 하나에만 설치하는 GitHub App으로 바꾸는 방법이 있습니다.
- **충돌·원자성**: 커밋은 Git Data API로 여러 파일(글+그림)을 한 커밋에 넣고, 불러온 시점의 파일 sha가 그대로일 때만 씁니다. 브랜치는 fast-forward로만 옮깁니다(강제 푸시 없음).
- **관리자 페이지 자체**: `noindex`, 메뉴 미노출, 배포본에는 CSP(`connect-src`는 사이트와 Worker만, `object-src 'none'`, `base-uri 'none'`). 미리보기는 스크립트가 꺼진 sandbox iframe에서 정화된 HTML만 보여 줍니다.

---

## 3. 지금 브랜치 상태와 주의점 (중요)

- 운영 브랜치 `main`에서 `src/content/posts`, `projects`, `archive`를 관리합니다. 관리자 화면은 선택한 브랜치에 해당 폴더가 있는지 확인합니다.
- 화면 위쪽에 **대상 브랜치**와 `운영`/`작업` 표시가 늘 보입니다. `운영`(main)에 쓸 때는 커밋 창에서 확인 체크를 해야 하고, 저장하면 Actions가 사이트를 다시 배포합니다. `작업` 브랜치는 배포되지 않습니다.
- 운영 관리자 화면은 <https://jihunmoon04.github.io/admin/>입니다. 실험할 때는 4장(모의)이나 5-6(로컬 화면 + 실제 Worker)을 참고하세요.
- **공개 저장소 주의**: 이 저장소는 공개라서, 임시저장한 초안(`draft: true`)과 올린 그림도 GitHub에서 누구나 볼 수 있습니다. 지운 파일도 커밋 기록에 남습니다. 공개되면 안 되는 메모는 관리자 화면에 저장하지 마세요(브라우저 로컬 백업은 GitHub로 가지 않습니다).

---

## 4. 계정 없이 먼저 해 보기 (로컬 모의)

Cloudflare·GitHub 설정 없이 화면 전체 흐름을 시험할 수 있습니다. 실제 저장소·디스크에는 아무것도 쓰지 않습니다.

```powershell
# 터미널 1
cd admin-worker
npm run mock          # http://127.0.0.1:8787 — 가짜 GitHub(메모리)

# 터미널 2 (저장소 루트)
npm run dev           # http://localhost:4321/admin/
```

- `redesign/blog-portfolio` = 지금 작업 폴더의 `src/content` 사본, `main` = 로컬 git `main`의 사본(옛 구조)
- 로그인 버튼 → "모의 GitHub 승인 화면"에서 소유자 / 다른 사용자 / 거부를 고를 수 있습니다
- 저장한 내용은 모의 서버를 끄면 사라집니다. 커밋 기록은 <http://127.0.0.1:8787/__mock/log>
- 개발 서버를 처음 열 때 Vite가 새 라이브러리를 준비하느라 페이지가 한 번 새로고침될 수 있습니다

자동 테스트:

```powershell
npm run test:admin     # Worker(인증·권한·CRUD·경로·충돌) + 화면 로직(frontmatter 보존·미리보기 정화)
```

---

## 5. 처음 연결하기 (순서대로)

### 5-1. Cloudflare 준비

1. <https://dash.cloudflare.com> 가입(무료). **Workers & Pages**에 처음 들어가면 `workers.dev` 하위 도메인을 정합니다(예: `jihun`). Worker 주소는 `https://jihun-admin.<하위도메인>.workers.dev`가 됩니다.
2. 이 컴퓨터에서 로그인:
   ```powershell
   cd admin-worker
   npx wrangler@4 login
   ```

### 5-2. GitHub OAuth App 만들기

GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**

| 항목 | 값 |
| --- | --- |
| Application name | `jihun admin` (아무거나) |
| Homepage URL | `https://jihunmoon04.github.io` |
| Authorization callback URL | `https://jihun-admin.<하위도메인>.workers.dev/auth/callback` |
| Enable Device Flow | 끔 |

만든 뒤:
- **Client ID**(공개값) → `admin-worker/wrangler.toml`의 `GITHUB_CLIENT_ID`에 넣기
- **Generate a new client secret** → 화면에 한 번만 보입니다. 바로 아래 명령의 입력 칸에 붙여 넣으세요(파일·채팅에 적지 않기):
  ```powershell
  npx wrangler@4 secret put GITHUB_CLIENT_SECRET
  ```

### 5-3. 세션 비밀키 만들기

무작위 값을 만들어 바로 Worker에 넣습니다(화면에 출력되지 않음).

```powershell
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))" | npx wrangler@4 secret put SESSION_SECRET
```

이 값을 바꾸면 모든 세션이 즉시 무효가 됩니다(비상시 로그아웃 수단).

### 5-4. 1차 배포 — 시험용 설정

처음에는 운영 브랜치를 빼고 시험 브랜치에서만 쓰도록 `wrangler.toml`의 `[vars]`를 잠깐 이렇게 둡니다.

```toml
ALLOWED_BRANCHES = "admin-sandbox"
DEFAULT_BRANCH = "admin-sandbox"
PRODUCTION_BRANCH = "main"
DEV_ORIGINS = "http://localhost:4321"
```

```powershell
npm run deploy
```

배포 후 `https://jihun-admin.<하위도메인>.workers.dev/health`를 열어 `"ok": true`인지 봅니다. `false`면 `problems`에 빠진 설정 이름이 나옵니다(값은 나오지 않음).

### 5-5. 시험 브랜치 준비 (직접 결정할 일)

관리자 화면은 GitHub에 있는 브랜치만 다룹니다. 시험이 필요하면 운영 브랜치를 기준으로 별도 브랜치를 만듭니다.

```powershell
git fetch origin main
git push origin origin/main:refs/heads/admin-sandbox
```

`admin-sandbox`는 배포되지 않으니 마음껏 저장·삭제해 봐도 됩니다. 끝나면 GitHub에서 지우면 됩니다.

### 5-6. 로컬 화면 + 실제 Worker로 시험

```powershell
# 저장소 루트, PowerShell
$env:PUBLIC_ADMIN_API_URL = 'https://jihun-admin.<하위도메인>.workers.dev'
npm run dev
```

<http://localhost:4321/admin/> → GitHub로 로그인 → `admin-sandbox`에서 글 임시저장·발행·그림·삭제를 해 보고, GitHub의 커밋 기록으로 확인합니다.
다른 GitHub 계정(또는 시크릿 창의 다른 계정)으로 로그인하면 거절되는지도 봅니다.

### 5-7. 사이트에 연결 (개편 병합 때 함께)

1. `src/lib/site.ts`의 `SITE.admin.apiUrl`에 Worker 주소를 넣습니다(끝에 `/` 없이, 공개값).
2. 개편을 `main`에 병합·push하면 Actions가 배포합니다 → <https://jihunmoon04.github.io/admin/>
   - 순서: **Worker 먼저**(5-4), **사이트 나중**. 사이트가 먼저 나가면 관리자 화면이 "관리 서버에 연결하지 못했습니다"만 보여 줍니다(다른 페이지에는 영향 없음).

### 5-8. 운영 설정으로 Worker 다시 배포

```toml
ALLOWED_BRANCHES = "main"            # 시험 브랜치도 계속 쓰려면 "main,admin-sandbox"
DEFAULT_BRANCH = "main"
DEV_ORIGINS = ""                     # 로컬 주소 허용 끄기
```

```powershell
npm run deploy
```

---

## 6. 운영 점검 체크리스트

- [ ] `…workers.dev/health` → `ok: true`, `mock: false`
- [ ] `/admin/` 첫 화면에 "관리 서버 연결됨"이 보이고, 모의 배지가 없음
- [ ] 소유자 로그인 성공, 다른 계정은 "소유자 계정만" 안내와 함께 거절
- [ ] 대상 브랜치가 `운영 · main`으로 보이고, 노란 운영 안내가 뜸
- [ ] 새 글 → **임시저장** → GitHub에 `draft: true` 커밋, Actions 끝난 뒤 공개 사이트에는 안 보임
- [ ] **발행** → 커밋 창에서 확인 체크 없이는 버튼이 꺼져 있음 → 체크 후 커밋 → 몇 분 뒤 공개 페이지에 보임
- [ ] 그림을 넣은 글 발행 → 같은 커밋에 `figures/그림` 포함, 공개 페이지에 그림이 보임
- [ ] 브라우저 탭 두 개로 같은 글을 고쳐 저장 → 두 번째 탭에 충돌 비교 창
- [ ] 시험 글 삭제(이름 입력 필요) → 커밋 확인 → 공개 페이지에서 사라짐
- [ ] 로그아웃 → GitHub **Settings → Applications → Authorized OAuth Apps**에서 이 앱 토큰이 사라졌는지(또는 다음 로그인 때 새로 승인)
- [ ] 브라우저 개발자 도구 Application 탭: 쿠키 없음, sessionStorage에 `v1.`로 시작하는 암호문만

---

## 7. 평소 쓰는 법

- **글**: 목록 → `+ 새 글` → 제목·주소(영문) → 편집 → `임시저장`(작업 브랜치에선 바로 커밋, 운영에선 확인 창) / `발행…`
- **발행한 글 고치기**: `저장…`. 다시 숨기려면 `초안으로 내리기…`
- **프로젝트**도 글처럼 임시저장할 수 있습니다. 개요를 초안으로 내리면 하위 문서도 함께 숨겨집니다. 이미 공개한 문서의 발행을 취소하면 기존 페이지가 내려갑니다.
- **아카이브**는 운영 브랜치에 저장하면 배포 뒤 바로 공개됩니다.
- **그림**: 도구 막대 `그림`, 끌어다 놓기, 붙여넣기. 글 폴더 아래 `figures/`에 저장되고 본문에는 `![설명](./figures/이름.webp)`이 들어갑니다. 저장(커밋)할 때 함께 올라갑니다
- **단축키**: `Ctrl+S` 기본 저장 동작, `Ctrl+B` 굵게
- **로컬에서도 같이 작업할 때**: 관리자에서 저장한 뒤 로컬 작업 전에 `git pull`을 먼저 하세요. 로컬 변경을 push하기 전에도 `git pull`로 관리자 커밋을 받아야 합니다
- **원문 편집**: 정보 칸의 `원문(YAML) 편집`으로 frontmatter를 직접 고칠 수 있습니다. 형식이 틀리면 저장을 막고 이유를 보여 줍니다

### 미리보기의 한계

- MDX의 `import`/`export`와 컴포넌트(`<WebSlideDeck … />` 등)는 실행하지 않고 자리 표시로만 보입니다
- 본문 HTML 그림(`![](./figures/x.html)` 시뮬레이터)은 실행하지 않습니다 — 저장 후 사이트에서 확인
- 원시 HTML은 안전한 태그·속성만 보여 줍니다. 실제 사이트에서는 원래대로 동작합니다(스크립트가 있으면 커밋 창에서 경고)
- 목차 메뉴, 댓글, 코드 복사 버튼 등 페이지 기능은 미리보기에 없습니다

---

## 8. 문제 해결

| 증상 | 원인·조치 |
| --- | --- |
| "관리 서버(Worker) 주소가 설정되지 않았습니다" | `SITE.admin.apiUrl`이 비어 있음 → 5-7 |
| "관리 서버에 연결하지 못했습니다" | Worker 주소 오타, 배포 안 됨, 또는 화면 주소가 `ADMIN_ORIGIN`/`DEV_ORIGINS`와 다름(끝의 `/`, http/https까지 정확히) |
| 로그인 뒤 `token_exchange_failed` | Client ID/Secret 불일치, 또는 OAuth App의 콜백 주소가 Worker 주소와 다름 |
| `state_expired` | 10분 넘게 걸렸거나 다른 탭에서 로그인을 새로 시작함 → 다시 로그인 |
| `not_owner` | GitHub에 다른 계정으로 로그인돼 있음 → github.com에서 로그아웃 후 다시 |
| "원격 저장소에 '…' 브랜치가 없습니다" | 아직 push하지 않은 브랜치 → push하거나 다른 브랜치 선택 |
| `rate_limited` | GitHub API 한도(시간당 5,000회). 잠시 뒤 다시 |
| Worker 오류 1102 | 무료 플랜 CPU 한도(요청당 10ms) 초과 — 아주 큰 그림 등. 그림을 줄여서 다시 |
| 저장 충돌 창 | 다른 곳에서 먼저 고침 → 바뀐 줄을 보고 덮어쓰기/최신본 받기(내 편집은 파일로 내려받음) |
| 운영 브랜치 커밋 버튼이 꺼져 있음 | 커밋 창의 "운영 브랜치에 커밋하는 것을 확인했습니다" 체크 |

무료 플랜 한도: 하루 10만 요청, 요청당 CPU 10ms, 외부 하위 요청 50개. 목록은 frontmatter를 40개씩 나눠 읽고, 한 번 읽은 것은 브라우저에 sha 기준으로 캐시합니다.

---

## 9. 비상시 권한 끊기

1. GitHub **Settings → Applications → Authorized OAuth Apps** → 이 앱 **Revoke** (모든 토큰 즉시 무효)
2. `SESSION_SECRET`을 새 값으로 교체(5-3) → 모든 세션 무효
3. 필요하면 OAuth App의 Client Secret 재발급 후 `GITHUB_CLIENT_SECRET` 교체
4. 관리자 화면을 아예 끄려면 Cloudflare에서 Worker 삭제(사이트의 다른 페이지에는 영향 없음)
