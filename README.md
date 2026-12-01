# The Moon Ledger

배운 것과 만든 것을 기록하는 개인 신문 — https://jihunmoon04.github.io

Astro로 만든 정적 사이트입니다. 1~4면 표지(대문·프로젝트·학습·기록)에서 시작해 면을 넘기며 이동하고, 프로젝트나 과목 하나가 **펼친 지면 하나**가 되어 그 안의 기사들을 옆으로 넘겨 읽습니다.

---

## 기사 올리기 — 요약

**웹 코드는 건드리지 않습니다.** `src/content/` 아래 알맞은 폴더에 파일을 넣고 `main`에 푸시하면 끝입니다.

1. 파일 추가 (아래 [어디에 무엇을](#어디에-무엇을))
2. 로컬에서 확인 (선택): `npm run dev` → http://localhost:4321
3. 커밋하고 `main`에 푸시 → GitHub Actions가 빌드·배포 (1~2분)

파일을 넣으면 아래가 **자동으로** 바뀝니다.

- 1~4면 표지의 목록·카드, "최근 업데이트", 이번 호 지표(개수·호수)
- 면 번호(2-A, 3-B …)와 넘김 순서, 펼친 지면의 기사 순서
- 기사 양옆의 흐린 세로 제목, 이전/다음 기사 링크
- 기사 왼쪽 위 "오늘의 지면" 안내 상자 (신문 전체의 면·지면 목록, 누르면 그 지면으로 넘어감)
- 같은 폴더의 첨부 파일(PDF·HTML 슬라이드·이미지) 목록과 주소

---

## 어디에 무엇을

```
src/content/
├─ projects/            2면 프로젝트 — 폴더 하나 = 펼친 지면 하나
│  └─ himari/
│     ├─ index.mdx      프로젝트 소개 (지면의 첫 기사, 머리기사)
│     ├─ devlog-01.mdx  세부 문서 (같은 지면의 다음 기사들)
│     └─ slides.html    첨부 파일 (자동으로 자료 목록에 올라감)
├─ study/               3면 학습 — 과목 폴더 하나 = 펼친 지면 하나
│  └─ digital-logic/
│     ├─ _course.json   과목 정보 (필수)
│     ├─ karnaugh-map.md 노트 (주차 순서로 정렬)
│     └─ notes.pdf      첨부 파일 (과목 자료실에 올라감)
└─ logs/                4면 기록 — 한 달치가 펼친 지면 하나
   └─ 2026-11-site-architecture.mdx
```

파일 이름이 곧 주소가 됩니다. `study/digital-logic/karnaugh-map.md` → `/study/digital-logic/karnaugh-map`. 영문 소문자와 `-`를 쓰세요.

### `.md`와 `.mdx`

- **`.md`**: 글·표·수식만 있을 때. 수식이 많은 노트는 `.md`가 안전합니다.
- **`.mdx`**: 본문에 컴포넌트(PDF 뷰어, 슬라이드, 실습 위젯)를 넣을 때. 단, 본문의 `{ }`는 코드로 해석되므로 글에 중괄호가 필요하면 `` `{}` ``처럼 코드로 감싸세요.

---

## 2면 · 프로젝트

### 새 프로젝트

`src/content/projects/<이름>/index.mdx`

```yaml
---
title: 'Himari'                       # 필수
tagline: '한 줄 소개'                  # 카드·기사 머리 아래 문구
status: 'IN PROGRESS'                 # IN PROGRESS | ACTIVE | SHIPPED | ARCHIVED
period: '2026.09 — 진행 중'
role: '기획 · 백엔드'                   # 선택
stack: ['TypeScript', 'React']
cover: './cover.png'                  # 선택. 없으면 하프톤 달 그림을 자동으로 그림
slideUrl: './himari-slides.html'      # 선택. 같은 폴더의 HTML 발표자료를 기사에 실음
order: 1                              # 작을수록 앞. 1면 톱기사 = order가 가장 작은 프로젝트
---

본문 (마크다운)
```

### 프로젝트의 세부 문서 (같은 지면의 다음 기사)

같은 폴더에 `.md`/`.mdx`를 더 넣으면 됩니다. `order` 순서로 소개 기사 오른쪽에 이어 붙습니다.

```yaml
---
title: 'DevLog #01 — 구조 결정'
tagline: '설계 과정 기록'
docType: 'DEVLOG'          # 기사 머리의 꼬리표
period: '2026.11.27'
order: 1
updatedAt: 2026-11-27      # 넣으면 1면 "최근 업데이트"에 올라감
---
```

### 첨부 파일

프로젝트 폴더에 넣은 `.md`/`.mdx`가 아닌 파일은 모두 2면 "발표 · 자료실"에 자동으로 올라가고, 본문에서는 `./파일명`으로 링크합니다. 소개 기사에는 폴더의 PDF가 자동으로 미리보기로 붙습니다.

---

## 3면 · 학습

### 새 과목

`src/content/study/<과목폴더>/_course.json`

```json
{
  "title": "디지털 회로개론",
  "code": "CS-101 // LOGIC",
  "desc": "과목 소개 한두 문장",
  "order": 1
}
```

과목 폴더에 넣은 PDF 등 첨부 파일은 과목 소개 기사(지면의 첫 기사)의 자료실에 자동으로 올라가고 PDF는 미리보기로 붙습니다.

### 새 노트

`src/content/study/<과목폴더>/<노트이름>.md`

```yaml
---
title: '카르노 맵으로 최소 SOP 구하기'   # 필수
course: '디지털 회로개론'
week: 'WEEK 07'                       # 숫자로 정렬 (WEEK 07 → 7). 없으면 맨 뒤
summary: '한두 문장 요약'
updatedAt: 2026-11-30                 # 3면 "최근 정리한 노트" 순서
tags: ['카르노맵', '최소화']
---
```

- 지면 안의 순서: 과목 소개 → 노트(주차 순).
- 수식은 `$a+b$`(문장 안), `$$ ... $$`(따로 한 줄)로 씁니다. (KaTeX)
- 강의 PDF·교재처럼 **저작권이 다른 사람에게 있는 자료는 올리지 마세요.** 이 저장소는 공개입니다.

---

## 단원으로 나누기 (프로젝트·과목 공통)

글이 많아지면 프로젝트·과목 폴더 안에 **하위 폴더(단원)** 를 만드세요. 단원 하나가 지면 하나가 됩니다 (연재 지면).

```
study/digital-logic/
├─ _course.json
├─ half-adder.mdx          폴더 밖 글 → 3-A  개요 지면 (과목 소개 다음)
├─ 01-combinational/       → 3-A1 조합회로
│  ├─ _unit.json           선택: { "title": "조합회로", "order": 1 }
│  ├─ karnaugh-map.md
│  └─ msi.md
└─ 02-sequential/          → 3-A2 순차회로
   ├─ flip-flops.md
   └─ counters.md
```

- 단원 이름·순서: `_unit.json`이 있으면 그 값, 없으면 폴더 이름 (`01-조합회로` → 1번째, "조합회로").
- 단원 폴더 안의 더 깊은 폴더에 든 글은 그 단원에 합쳐집니다(아래 장 폴더는 예외). 그림만 든 폴더는 그냥 첨부 폴더입니다.
- 주소에 폴더 이름이 들어갑니다: `/study/digital-logic/01-combinational/karnaugh-map`. 이미 공개한 글을 옮기면 주소가 바뀝니다.
- 단원 폴더 안의 글이 같은 폴더의 그림·PDF를 쓸 때는 `./그림.png`처럼 그 폴더 기준으로 씁니다.
- 바뀌는 곳: 면 번호(3-A1 …), 3면 과목 카드(노트 대신 단원 목록), 오늘의 지면 카드(지금 과목의 단원), 기사 머리(과목 · 단원 · 주차), ↓로 이어 읽기(단원 끝 → 다음 단원).
- 한 지면에 기사가 10편을 넘으면 빌드할 때 `[paper]` 경고가 나옵니다. 자동으로 나누지는 않으니 적당한 곳에서 폴더로 나누세요.

### 단원을 장으로 묶기

한 장(章)이 단원 여러 개로 나뉘면, 그 단원 폴더들을 **장 폴더**에 넣고 `_part.json`을 두세요. 지면은 그대로 단원마다 하나이고, 장은 폴더와 오늘의 지면 카드에서의 묶음일 뿐입니다.

```
study/algorithms/
├─ 04-dp/                  장 폴더 (지면 아님)
│  ├─ _part.json           필수: { "title": "4장 · 다이내믹 프로그래밍", "label": "4장", "order": 40 }
│  ├─ 01-foundations/      → 3-B1  4장 · DP 원칙과 격자·연쇄 문제
│  │  ├─ _unit.json        { "title": "DP 원칙과 격자·연쇄 문제", "order": 1 }
│  │  └─ dp-overview.md …
│  └─ 02-sequences/        → 3-B2  4장 · 수열 정렬과 다각형 분할
└─ 05-greedy/
   ├─ _part.json           { "title": "5장 · 그리디 방법", "label": "5장", "order": 50 }
   └─ 01-basics/ …         → 3-B4 (면 번호는 과목 안에서 이어짐)
```

- `_part.json`이 없으면 장 폴더로 보지 않습니다(그 폴더가 단원이 되고 안쪽 글은 거기에 합쳐짐).
- 단원 이름은 `label · 단원 title`로 붙어서 기사 머리·지면 이름·3면 카드에 나옵니다("4장 · DP 원칙과 …"). 오늘의 지면 카드에서는 장 이름 아래에 단원 이름만 보입니다.
- 순서: 장은 `_part.json`의 `order`(장 밖 단원의 `order`와 같은 줄에서 비교), 장 안의 단원은 `_unit.json`의 `order`.
- 글은 장 폴더에 바로 두지 말고 단원 폴더에 두세요.
- 주소: `/study/algorithms/04-dp/01-foundations/dp-overview`. 이미 공개한 글을 옮겼다면 `astro.config.mjs`의 `MOVED`에 예전 폴더 → 새 폴더를 적어 두면 예전 주소가 새 주소로 넘어갑니다.

---

## 4면 · 기록

`src/content/logs/<이름>.mdx` (또는 `.md`)

```yaml
---
title: '개인 사이트 설계 노트'
category: 'SITE LOG'
summary: '한두 문장 요약'
publishedAt: 2026-11-27     # 이 날짜의 달 지면(2026년 11월 기록)에 실림
tags: ['Astro']
---
```

같은 달의 기록은 한 지면에 최신순으로 실리고, 달이 바뀌면 새 지면(4-B …)이 생깁니다.

---

## 본문에 넣을 수 있는 것 (`.mdx`)

```mdx
import PdfViewer from '@/components/PdfViewer';
import WebSlideDeck from '@/components/WebSlideDeck';
import LogicGateLab from '@/components/LogicGateLab';
import SortStepper from '@/components/SortStepper';

<PdfViewer client:visible src="./notes.pdf" title="요약 PDF" />

<WebSlideDeck
  client:visible
  deckTitle="발표 제목"
  slides={[{ kicker: '01 // 문제', title: '왜 만들었나', body: '설명', bullets: ['항목'] }]}
/>

<LogicGateLab client:visible />
<SortStepper client:visible />
```

이미지는 같은 폴더에 넣고 `![설명](./그림.png)`. 원본 색 그대로 실립니다.

### 개념을 보여 주는 HTML 그림 (`.md`·`.mdx` 모두)

글 중간, 빈 줄로 띄운 한 줄에 이미지처럼 쓰면 그 자리에 **움직이는 그림**이 들어갑니다. 글을 나눌 필요가 없습니다.

```md
본문 …

![D 래치와 상승 에지 D 플립플롭 — 캡션으로 쓰일 설명](./figures/latch-vs-edge.html)

본문 계속 …
```

- 그림 번호(그림 1, 2 …)는 기사마다 자동. 설명은 캡션이 됩니다.
- 높이는 그림 내용에 맞춰 자동. 고정하려면 `![설명](./x.html "480")`(px) 또는 `"4:3"`(비율).
- 지금 읽는 기사일 때만 실행되고, 넘기는 동안·옆 기사일 때는 제목만 보입니다.
- **`figures/` 같은 하위 폴더에 두세요.** 과목·프로젝트 폴더 바로 아래 둔 HTML은 자료실 목록에도 올라갑니다. (`.md`가 없는 폴더는 단원으로 치지 않습니다.)
- 야간판: 신문이 그림의 `<html>`에 `data-theme="paper"` / `"night"`를 달아 줍니다. 그림에 `<meta name="color-scheme" content="light dark">`를 넣고 `:root[data-theme='night'] { … }`로 색을 바꾸면 그대로 쓰고, 없으면 신문이 살짝 어둡게 덮습니다. 배경은 투명(`html { background: transparent }`)으로 두면 지면 색과 이어집니다.
- 예시: `src/content/study/digital-logic/figures/latch-vs-edge.html` (파형을 눌러 바꿔 보는 그림).

---

## 읽는 법 (키보드)

| 키 | 동작 |
| :--- | :--- |
| ↓ / ↑ | 화면 높이의 4/5씩 내려(올려) 읽기. 기사 끝(맨 위)에 닿은 뒤 한 번 더 누르면 다음(이전) 기사 → 지면이 끝나면 신문의 다음(이전) 면. ↓만 계속 누르면 1면부터 마지막 기록까지 이어 읽음 |
| ← / → | 표지에서는 이웃한 표지로, 기사에서는 같은 지면의 옆 기사로 |
| Esc | 기사에서 들어온 표지로 돌아가기 |

## 사이트 설정

제호·헤드라인·소개·링크 등은 `src/lib/site.ts`의 `SITE` 한 곳에서 고칩니다.

## 로컬 실행

```bash
npm install
npm run dev       # 개발 서버 (http://localhost:4321)
npm run build     # dist/에 정적 사이트 생성
npm run preview   # 빌드 결과 미리보기
```

Node 22 이상을 권장합니다.

## 배포

`main`에 푸시하면 `.github/workflows/deploy.yml`이 빌드해 GitHub Pages에 올립니다. 진행 상황은 GitHub 저장소의 **Actions** 탭에서 볼 수 있습니다.

## 구조 (코드를 고칠 때)

| 파일 | 역할 |
| :--- | :--- |
| `src/lib/paper.ts` | 면 순서와 펼친 지면 구성 (어떤 기사가 어느 지면에 몇 번째로) |
| `src/lib/pageturn.ts` | 면 넘김 (화면 가운데를 접어 넘기는 종이) |
| `src/lib/spread.ts` | 펼친 지면: 개관 지면 · 확대 · 기사 옆으로 넘기기 |
| `src/lib/fit.ts` | 표지를 화면 높이에 맞춤 |
| `src/components/fronts/` | 1~4면 표지 |
| `src/components/Spread.astro` | 펼친 지면(속지) 마크업 |
| `src/styles/global.css` | 전체 스타일 |
