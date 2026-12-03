---
title: '프로그래머블 논리 소자: PROM, PLA, PAL'
course: '디지털 회로개론'
courseSlug: 'digital-logic'
week: '04 (LEC 14–15)'
summary: '고정·가변 AND·OR 배열 구조에 따라 나뉘는 PROM·PLA·PAL의 차이, PLA의 곱항 공유와 출력 극성(T/C), PAL의 고정 OR 우회 설계를 정리합니다.'
updatedAt: 2026-12-03
tags: ['PLD', 'PROM', 'PLA', 'PAL']
---

대규모 집적(LSI)이 보편화되면서 매번 전용 게이트 배선을 새로 설계하지 않고, 규칙적인 **AND 배열 + OR 배열** 칩에서 연결 퓨즈만 끊거나 이어 여러 부울 함수를 한꺼번에 구현하는 **프로그래머블 논리 소자(Programmable Logic Device, PLD)** 를 쓰게 되었다.

## 1. PLD의 공통 구조와 배열 표기

모든 기본 PLD는 **입력 버퍼(원래 신호와 보수 생성) $\to$ AND 배열(곱항 생성) $\to$ OR 배열(곱항의 합 = SOP)** 세 단계로 이루어진다. 강의 도면의 간략 표기법은 다음과 같이 읽는다.

- 교차점의 **`×`**: 프로그래밍으로 **살아 있는 퓨즈 연결**.
- 교차점의 **`•`**: 제조 단계에서 이미 **고정된 배선**.
- 표시가 없는 교차점: 연결 없음.
- AND/OR 게이트 기호 안의 **`×`**: 해당 게이트의 입력 퓨즈가 모두 유지됨(단일 수직선 위에 여러 입력을 겹쳐 그릴 때 사용).

| 소자 | AND 배열 | OR 배열 | 핵심 특징 |
| :--- | :---: | :---: | :--- |
| **PROM** | 고정 (= 디코더) | **설정 가능** | $2^n \times m$, 가능한 **모든 최소항**을 미리 생성 |
| **PLA** | **설정 가능** | **설정 가능** | 필요한 곱항만 만들고 여러 출력이 **공유** 가능 |
| **PAL** | **설정 가능** | 고정 | 각 출력 OR 게이트에 연결되는 **곱항 수가 제한**됨 |

![PROM·PLA·PAL 배열 구조 비교 — 탭을 바꾸고 입력 비트를 눌러 고정(•)·가변(×) 연결, 활성 곱항선, 출력 극성(T/C)을 확인한다](./figures/pld-array-compare.html)

## 2. PROM ($2^n \times m$): 모든 최소항에서 골라 쓰기

**PROM(Programmable Read-Only Memory)** 은 고정된 AND 배열이 곧 $n$-to-$2^n$ **디코더**로 동작해 $2^n$개의 모든 최소항 $m_0 \sim m_{2^n-1}$을 미리 만들어 둔다. 사용자는 설정 가능한 OR 배열에서 각 출력 함수가 $1$인 주소의 최소항 선에만 퓨즈를 남기면 된다.

- **규모 표기**: 입력(주소)이 $n$비트이고 출력(데이터)이 $m$비트이면 **$2^n \times m$ PROM**이라 하며, 특정 주소가 들어올 때 나오는 $m$비트 출력 묶음을 **워드(word)** 라고 한다.
- **예:** $g_1(x_2,x_1,x_0) = \Sigma m(0, 3, 6)$, $g_2(x_2,x_1,x_0) = \Sigma m(1, 3, 7)$을 $8 \times 2$ PROM에 넣으면, $3$번 최소항 선($\overline{x_2}x_1 x_0$)은 $g_1$과 $g_2$의 OR 선 모두에 연결된다. 주소 `011`을 넣으면 `11`, 주소 `110`을 넣으면 `10`을 읽는다.

## 3. PLA ($n \times p \times m$): 곱항 공유와 출력 극성(T/C)

PROM은 입력 변수 $n$이 늘어나면 최소항이 $2^n$개로 폭발하고, 실제로 쓰지 않는 최소항까지 모두 만들어 낭비가 크다. **PLA(Programmable Logic Array)** 는 AND 배열과 OR 배열을 **모두** 프로그래밍할 수 있어 실제로 필요한 곱항만 만든다. $n \times p \times m$ PLA에서 $n$은 입력 수, $p$는 내부에 만들 수 있는 **최대 곱항(AND 게이트) 수**, $m$은 출력 수다.

### 곱항 공유(Product Term Sharing)

두 함수를 **따로따로** 최소화하면 필요한 곱항 수 $p$를 초과할 수 있다. PLA에서는 한 곱항 선을 여러 출력의 OR 게이트에 동시에 연결할 수 있으므로, **서로 다른 곱항의 총 개수**가 줄어들도록 두 식을 함께 고른다.

- 예: $f_1 = \Sigma m(0,1,5,6)$, $f_2 = \Sigma m(2,3,5)$에서 $f_1 = \overline{x}\,\overline{y} + \overline{y}z + xy\overline{z}$ (리터럴 최소 3항)와 $f_2 = \overline{x}y + x\overline{y}z$ (2항)를 따로 고르면 서로 다른 곱항이 **5개**다. 반면 $f_1$에서 $\overline{y}z$ 대신 $x\overline{y}z$를 택하면 두 함수가 $x\overline{y}z$를 공유해 전체 곱항 수가 **4개**로 줄어든다.

### 보수 출력(T/C)과 프로그래밍 표

강의의 PLA는 OR 배열 뒤에 제어 가능한 **XOR 게이트**를 달아, 출력 극성을 **그대로(True, T: 제어=0)** 또는 **반전(Complement, C: 제어=1)** 으로 고를 수 있다. 따라서 원함수 $F$를 직접 만드는 대신 $\overline{F}$를 만들어 다른 출력과 곱항을 공유한 뒤 끝에서 한 번 뒤집으면 AND 게이트를 더 아낄 수 있다.

**예:** $F(a,b) = \overline{a} + b$, $G(a,b) = a\overline{b}$를 구현해 보자. 드모르간 법칙에 의해 $\overline{F} = \overline{\overline{a} + b} = a\overline{b}$이므로 두 함수가 **단 하나의 곱항 $a\overline{b}$** 를 공유할 수 있다.

| 곱항 번호 | 곱항 | 입력 $a$ | 입력 $b$ | 출력 $F$ | 출력 $G$ |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | $a\overline{b}$ | `1` | `0` | `1` | `1` |
| **극성** | | | | **C** (반전) | **T** (그대로) |

- 입력 칸: `1`은 원래 신호, `0`은 보수, `-`는 연결 없음.
- 출력 칸: `1`은 OR 연결, `-`(또는 공백)는 연결 없음.
- **검산**: $ab = \texttt{10}$이면 곱항 $a\overline{b} = 1 \Rightarrow F = \overline{1} = 0$, $G = 1$. $ab = \texttt{00}$이면 곱항 $= 0 \Rightarrow F = \overline{0} = 1$, $G = 0$.

## 4. PAL: 고정 OR 배열의 제약과 외부 피드백 우회

**PAL(Programmable Array Logic)** 은 AND 배열만 설정할 수 있고 OR 배열 배선은 고정되어 있다. PLA보다 가격이 싸고 프로그래밍이 쉽지만, **각 출력 OR 게이트가 받을 수 있는 곱항 수에 고정 상한**이 있어 다른 출력의 남는 AND 게이트를 빌려 쓸 수 없다.

강의 예제의 $4$입력 $3$출력 PAL은 $f_1, f_2$가 최대 **3곱항**, $f_3$이 최대 **2곱항**만 받을 수 있다. 여기에 다음 두 함수를 구현한다고 하자.

$$
\begin{aligned}
f_1(x,y,z) &= \Sigma m(1,2,4,5,7) = x\overline{y} + xz + \overline{y}z + \overline{x}y\overline{z} \quad (4\text{곱항 — 초과!}) \\
f_2(x,y,z) &= \Sigma m(0,1,3,5,7) = z + \overline{x}\,\overline{y} \quad (2\text{곱항 — 가능})
\end{aligned}
$$

$f_1$은 4개의 곱항이 필요해 3입력 OR 게이트에 한 번에 못 넣는다. 이때 남는 $f_3$ 출력(최대 2곱항)에 앞의 두 항을 먼저 만들고, **$f_3$의 출력을 칩 밖 배선(외부 피드백)으로 여분 입력 핀에 되돌려** $f_1$에 합친다.

$$
f_3 = x\overline{y} + xz, \qquad f_1 = f_3 + \overline{y}z + \overline{x}y\overline{z} \quad (3\text{곱항!})
$$

- **검산**: $xyz = \texttt{111}$일 때 $xz = 1 \Rightarrow f_3 = 1 \Rightarrow f_1 = 1$ ($m_7 \in f_1$과 일치). $xyz = \texttt{010}$일 때 $f_3 = 0, \overline{y}z = 0, \overline{x}y\overline{z} = 1 \Rightarrow f_1 = 1$ ($m_2 \in f_1$과 일치).
- (참고: 이 피드백 우회는 $f_3$ 출력 핀과 여분 입력 핀을 하나씩 소모하며, 신호가 배열을 두 번 거쳐 지연이 늘어난다.)

## 5. 스스로 확인하기

**1.** $8 \times 2$ PROM에 $g_1(x_2,x_1,x_0) = \Sigma m(0, 2, 5, 7)$, $g_2(x_2,x_1,x_0) = \Sigma m(1, 2, 4, 7)$을 저장할 때, (a) OR 배열의 $2$번과 $7$번 최소항 선은 어느 출력에 연결되는가? (b) 주소 `101`과 `010`에서 읽히는 워드 $g_1 g_2$는 각각 무엇인가?

<details>
<summary>풀이 보기</summary>

- (a) $2$와 $7$은 $g_1, g_2$ 모두의 최소항 목록에 들어 있으므로, $2$번과 $7$번 최소항 선은 **$g_1$과 $g_2$의 OR 선 모두**에 연결된다.
- (b) 주소 `101`(5)은 $g_1$에만 있으므로 **$g_1 g_2 = \texttt{10}$**. 주소 `010`(2)은 둘 다에 있으므로 **$g_1 g_2 = \texttt{11}$**.

</details>

**2.** $2$입력 $2$출력 PLA($2 \times p \times 2$)로 $F_1(a,b) = \Sigma m(0, 1, 2) = \overline{a} + \overline{b}$와 $F_2(a,b) = \Sigma m(3) = ab$를 **곱항 $1$개만 써서** 구현하는 PLA 프로그래밍 표(입력 칸, 출력 칸, T/C 극성)를 작성하고 $ab = \texttt{11}$과 $\texttt{01}$에서 검산하라.

<details>
<summary>풀이 보기</summary>

- $\overline{F_1} = \overline{\overline{a} + \overline{b}} = ab = F_2$이므로 공통 곱항 $ab$ 하나만 생성하면 된다.
- PLA 표:
  - 곱항 1 (`a=1, b=1`): $F_1 = 1$, $F_2 = 1$
  - 출력 극성: **$F_1$: C (반전)**, **$F_2$: T (그대로)**
- 검산:
  - $ab = \texttt{11}$: 곱항 $= 1 \Rightarrow F_1 = \overline{1} = 0$, $F_2 = 1$ (정확).
  - $ab = \texttt{01}$: 곱항 $= 0 \Rightarrow F_1 = \overline{0} = 1$, $F_2 = 0$ (정확).

</details>

**3.** 출력당 최대 3곱항까지 허용되고 여분 입력 핀이 있는 3출력 PAL에서 $f_1(w,x,y,z) = w\overline{x} + \overline{w}x + y\overline{z} + \overline{y}z$와 $f_2 = wxyz$를 구현해야 한다. $f_1$의 4개 곱항을 한 OR 게이트에 넣을 수 없을 때 PAL에서 어떻게 우회 구현하는가?

<details>
<summary>풀이 보기</summary>

- 사용하지 않는 세 번째 출력 $f_3$에 앞의 두(또는 세) 항 $f_3 = w\overline{x} + \overline{w}x$를 먼저 구현한다(2곱항 $\le 3$곱항).
- $f_3$ 출력을 외부 배선으로 PAL의 여분 입력 핀에 연결한 뒤, $f_1 = f_3 + y\overline{z} + \overline{y}z$ (3곱항)로 구현하면 $f_1, f_2$ 모두 각 OR 게이트 제한(3곱항) 안에서 실현된다.

</details>

---

**강의자료 Lecture 14 p.55–89 · Lecture 15 p.2–30** · PLD 배열과 도면 표기, PROM 워드, PLA 곱항 공유 및 T/C 극성, PAL 고정 OR 제한과 피드백 우회.
