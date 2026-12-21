# jihun — 블로그 + 포트폴리오

배운 것과 만든 것을 기록하는 개인 사이트: https://jihunmoon04.github.io

Astro로 만든 정적 사이트입니다. **프로젝트**에는 작업 과정과 결과물을, **아카이브**에는 과목별 학습 노트를, **글**에는 기술 설명이나 문제 해결 과정 등 자유 주제의 글을 올립니다. 연관된 글은 선택적으로 시리즈로 묶을 수 있습니다.

| 메뉴 | 주소 | 내용 |
| :--- | :--- | :--- |
| 홈 | `/` | 소개 · 대표 프로젝트 · 최근 글 · 시리즈 · 아카이브 |
| 글 | `/posts` | 직접 쓴 블로그 글 (연도별), 시리즈 페이지 `/series/<id>` |
| 프로젝트 | `/projects` | 프로젝트 소개와 세부 문서 |
| 아카이브 | `/archive` | 과목별 학습 노트 (과목 → 단원 → 노트). 옛 주소 `/study/…`, `/logs/…`는 자동으로 여기로 이동 |
| 소개 | `/about` | `src/content/about.md` |

---

## 글 올리기 — 요약

**웹 코드는 건드리지 않습니다.**

1. `src/content/posts/_template.md`를 복사해서 새 파일을 만들고 씁니다.
2. 로컬에서 확인 (선택): `npm run dev` → http://localhost:4321
3. `draft: true`를 지우고 커밋 → `main`에 푸시하면 GitHub Actions가 배포 (1~2분)

```
src/content/
├─ posts/                 글 — 파일 하나 = 글 하나
│  ├─ _template.md        템플릿 ('_'로 시작하면 사이트에 안 올라감)
│  ├─ fsm-state-reduction.md
│  └─ huffman-proof/      그림을 같이 두려면 폴더로
│     ├─ index.md
│     └─ tree.svg
├─ series.json            시리즈 목록 (글의 series: 값)
├─ projects/              프로젝트 — 폴더 하나 = 프로젝트 하나
├─ archive/               과목별 학습 노트
└─ about.md               소개 페이지 본문
```

파일 이름이 곧 주소가 됩니다. `posts/fsm-state-reduction.md` → `/posts/fsm-state-reduction`. 영문 소문자와 `-`를 쓰세요.

---

## 글

```yaml
---
title: 'FSM 상태 축소가 왜 필요한지 드디어 이해했다'   # 필수
date: 2026-12-18                                    # 필수. 목록 순서
summary: '목록에 보일 한두 문장'
series: digital-logic       # 선택. series.json의 id
tags: ['FSM', '순차회로']
cover: './cover.png'        # 선택. 목록 썸네일 (없으면 시리즈 색 + 첫 글자)
backdrop: blossom           # 선택. 읽을 때 쓸 배경
draft: true                 # 선택. true면 npm run dev에서만 보이고 배포 안 됨
---
```

- 문제 해결 글에는 **문제 상황 → 원인과 해결 방법 → 결과와 한계** 순서의 템플릿을 제공합니다. 다른 주제라면 소제목은 자유롭게 바꾸세요.
- 시리즈가 있는 글은 위에 "시리즈 · n/N"과 시리즈 글 목록이, 아래에 시리즈 안의 이전/다음 글이 붙습니다.
- 제목(`##`, `###`)이 3개 이상이면 머리글 오른쪽에 '목차' 메뉴가 생깁니다.
- 수식은 `$a+b$`(문장 안), `$$ ... $$`(따로 한 줄)로 씁니다. (KaTeX)

### 시리즈

`src/content/series.json`에 추가합니다. `id`가 글의 `series:` 값입니다.

```json
{ "id": "digital-logic", "title": "디지털 회로개론", "desc": "한 줄 설명", "order": 1 }
```

글이 하나도 없는 시리즈는 홈에 보이지 않습니다.

---

## 프로젝트

`src/content/projects/<이름>/index.mdx`

```yaml
---
title: 'Himari'                       # 필수
tagline: '한 줄 소개'
status: 'IN PROGRESS'                 # IN PROGRESS | ACTIVE | SHIPPED | ARCHIVED
period: '2026.09 — 진행 중'
role: '기획 · 백엔드'                   # 선택
stack: ['TypeScript', 'React']
cover: './cover.png'                  # 선택. 카드 이미지
backdrop: sunset                      # 선택. 세부 문서도 이 배경을 사용
repoUrl: 'https://github.com/…'       # 선택
demoUrl: 'https://…'                  # 선택
slideUrl: './himari-slides.html'      # 선택
featured: true                        # 홈에 보일지 (앞의 2개)
order: 1                              # 작을수록 앞
---
```

- 같은 폴더에 `.md`/`.mdx`를 더 넣으면 **세부 문서**(개발 로그 등)로 붙습니다. `order`, `tagline`, `docType`, `period`를 씁니다.
- 프로젝트 개요와 세부 문서는 `draft: true`로 임시저장할 수 있습니다. 개요가 초안이면 하위 문서도 배포에서 제외됩니다. 개별 초안과 전용 그림을 함께 숨기려면 `<프로젝트>/<문서>/index.md`와 같은 폴더에 그림을 두세요. GitHub 공개 저장소의 원본은 누구나 볼 수 있습니다.
- 폴더에 넣은 그 밖의 파일(PDF, HTML 발표자료, 이미지)은 **첨부 자료**에 자동으로 올라갑니다.

---

## 본문에 넣을 수 있는 것

이미지는 같은 폴더에 넣고 `![설명](./그림.png)`.

**회로도(SVG)·움직이는 그림(HTML)**: 빈 줄로 띄운 한 줄에 이미지처럼 쓰면 그 자리에 "그림 N" 캡션과 함께 들어갑니다.

```md
![D 래치와 상승 에지 D 플립플롭](./figures/latch-vs-edge.html)
```

- HTML 그림은 화면 가까이 오면 불러오고, 높이는 내용에 맞춰 자동. 고정하려면 `"480"`(px) 또는 `"4:3"`(비율)을 따옴표 안에.
- 어두운 화면: 그림의 `<html>`에 `data-theme="paper"` / `"night"`가 붙습니다. `<meta name="color-scheme" content="light dark">`를 넣으면 그림이 스스로 색을 맞춘다고 보고, 없으면 살짝 어둡게 덮습니다.
- SVG는 `var(--ink)`, `var(--paper)`, `var(--sch-red)` 같은 색 이름을 쓰면 밝게/어둡게에 맞춰 바뀝니다.

**`.mdx`에서만** 컴포넌트를 쓸 수 있습니다.

```mdx
import PdfViewer from '@/components/PdfViewer';
import WebSlideDeck from '@/components/WebSlideDeck';

<PdfViewer client:visible src="./notes.pdf" title="요약 PDF" />
<WebSlideDeck client:visible deckTitle="발표 제목" slides={[{ kicker: '01', title: '왜 만들었나', body: '설명' }]} />
```

`.mdx` 본문의 `{ }`는 코드로 해석되므로 글에 중괄호가 필요하면 `` `{}` ``처럼 감싸세요.

---

## 아카이브

과목별 강의와 실습 노트를 정리합니다. 새 노트는 `src/content/archive/<과목>/<단원>/<노트>.md`에 추가하고 맨 위 설정에 `title`을 적습니다. 과목에 속하지 않는 독립적인 글은 `src/content/posts/`에 씁니다.

- 과목 폴더 + `_course.json`(`title`, `code`, `desc`, `order`)
- 단원 폴더(`_unit.json` 또는 `01-이름` 폴더 이름) → 과목 페이지에서 단원별로 묶임
- 장 폴더(`_part.json` {`title`, `label`, `order`}) → 단원 이름 앞에 '4장 · '처럼 붙음
- 노트 순서: 단원 순서 → `week` → `updatedAt`
- 신문판 시절에 달린 댓글(Utterances)은 옛 주소 기준으로 이어지도록 맞춰 두었습니다.

---

## 사이트 설정

이름·소개·링크는 `src/lib/site.ts`의 `SITE` 한 곳에서 고칩니다. 소개 페이지 본문은 `src/content/about.md`.

### 배경 그림

배경은 스크롤 중에도 고정됩니다. 밝은 화면에서는 본문 양쪽 여백에만 그림이 은은하게 비치고, 어두운 화면에서는 가장자리까지 불투명합니다. 배경을 바꾸면 종이, 구분선, 코드 블록, 강조색이 함께 바뀝니다. 밝게/어둡게는 별도로 고를 수 있습니다.

글, 아카이브 노트, 프로젝트의 맨 위 설정에 다음처럼 한 줄을 추가합니다.

```yaml
backdrop: blossom  # city(한밤의 책상), blossom(벚꽃 핀 창가), sunset(노을 진 호수), plain(배경 끄기)
```

- 글에 설정이 없으면 `series.json`에 있는 시리즈의 `backdrop`을, 프로젝트 세부 문서는 상위 프로젝트의 설정을 따릅니다. 기본값은 `src/lib/site.ts`의 `SITE.backdrop`입니다.
- 독자는 머리글의 그림 아이콘으로 모든 페이지의 배경을 고정할 수 있습니다. 선택은 이 브라우저에 저장되며 **페이지 기본값**을 고르면 위 설정을 다시 따릅니다.
- **시간대에 맞추기**는 페이지를 열 때의 기기 시각을 사용합니다. 06시부터 벚꽃 핀 창가, 16시부터 노을 진 호수, 19시부터 다음 날 06시 전까지 한밤의 책상을 보여줍니다. 읽는 중에는 바뀌지 않습니다.
- 새 그림은 `public/backdrop/`에 넣고 `src/lib/backdrops.ts`의 `BACKDROPS`에 항목을 추가합니다. `position`은 화면에 보일 위치, `paper`와 `ink`는 밝은 화면의 종이와 강조색, `night`와 `glow`는 어두운 화면의 종이와 강조색입니다. `shade`는 배경에 씌우는 음영의 농도입니다.

세 배경은 사람이 없는 가로형 일러스트입니다. 가운데를 본문이 가리므로 그림을 교체할 때는 양쪽 가장자리에 풍경이 남는 구도를 권장합니다.

## 로컬 실행

```bash
npm install
npm run dev       # 개발 서버 (http://localhost:4321)
npm run build     # dist/에 정적 사이트 생성
npm run preview   # 빌드 결과 미리보기
```

Node 22 이상을 권장합니다.

## 배포

`main`에 푸시하면 `.github/workflows/deploy.yml`이 빌드해 GitHub Pages에 올립니다.

## 관리자 화면 (`/admin/`)

브라우저에서 글·프로젝트·아카이브를 쓰고 고치면 GitHub에 커밋하는 본인 전용 화면입니다. 로그인과 커밋은 Cloudflare Worker(`admin-worker/`, 무료 플랜 `workers.dev`)가 GitHub OAuth로 대신하고, 배포는 위와 똑같이 `main` 커밋 → Actions입니다.

- 연결·배포·운영 점검: [`docs/admin-setup.md`](docs/admin-setup.md)
- 계정 없이 시험: `npm run admin:mock` + `npm run dev` → http://localhost:4321/admin/
- 테스트: `npm run test:admin`
- 공개 저장소라서 관리자에서 임시저장한 초안과 그림도 GitHub에서 누구나 볼 수 있고, 지워도 커밋 기록에 남습니다.

## 구조 (코드를 고칠 때)

| 파일 | 역할 |
| :--- | :--- |
| `src/content.config.ts` | 글·시리즈·프로젝트·아카이브의 frontmatter 형식 |
| `src/lib/content.ts` | 목록과 순서 (최신 글, 시리즈별 글, 아카이브 과목→단원→노트) |
| `src/lib/site.ts` | 사이트 설정, 날짜 형식 |
| `src/lib/content-assets.mjs` | `src/content/`의 첨부 파일 복사, 본문 그림(SVG·HTML) 변환, 코드 블록 |
| `src/lib/figures.ts` | HTML 그림 늦게 불러오기 · 높이 맞춤 · 밝게/어둡게 |
| `src/layouts/BaseLayout.astro` | 머리글 · 바닥글 · 공통 스크립트 |
| `src/pages/` | 페이지 (홈, 글, 시리즈, 프로젝트, 아카이브, 소개) |
| `src/styles/global.css` | 전체 스타일 |
| `src/pages/admin/`, `src/admin/` | 관리자 화면 (React) — frontmatter 보존 편집, 미리보기, Worker 호출 |
| `admin-worker/` | 관리자용 Cloudflare Worker — OAuth, 권한 확인, GitHub 커밋, 테스트·모의 서버 |
