---
title: "응용수학 II 길잡이"
course: "응용수학 II"
courseSlug: "applied-math-ii"
week: "00"
summary: "선형대수에서 연립 미분방정식까지 이어지는 여섯 단원의 관계를 살펴보고, 지금 풀고 있는 문제에 맞는 글을 찾는다."
updatedAt: 2026-12-22
tags: ["응용수학 II","선형대수","상미분방정식"]
---

두 수가 서로의 영향을 받으며 변한다. 매 단계에서 한 번씩 바뀐다면 점화식으로, 매 순간 변화율이 정해진다면 미분방정식으로 쓸 수 있다. 두 경우 모두 합과 차를 따로 보면 계산이 쉬워질 때가 있다.

$$
A=\begin{pmatrix}2&1\\1&2\end{pmatrix},
\qquad X_0=\binom10.
$$

이 행렬을 기억해 두자. 처음에는 벡터를 곱해서 $(2,1)^T$를 얻는다. 중간에는 같은 계산을 백 번 반복한 결과를 구한다. 마지막에는 처음 얻은 $(2,1)^T$가 **출발 순간의 속도**로 다시 등장한다.

## 처음 읽을 때의 학습 순서

**선형대수부터 시작한다면** 아래 1단원부터 3단원까지 순서대로 읽는다. 행 연산으로 해를 구한 뒤 해가 이루는 공간을 이해하고, 그 공간의 기저를 선택해 계산을 단순화한다.

**미분방정식부터 시작한다면** 미분과 적분을 알고 있을 때 4단원부터 읽을 수 있다. 5단원의 기본해에서는 [기저와 선형독립](/archive/applied-math-ii/02-spaces/basis)이 필요하고, 6단원에서는 [고유값과 고유벡터](/archive/applied-math-ii/03-spectrum/eigenvectors)를 다시 사용한다.

그래프를 먼저 보고 싶다면 [두 직선과 해의 개수](/archive/applied-math-ii/02-spaces/rank), [초기값과 해곡선](/archive/applied-math-ii/04-first-order/separation), [이산 반복과 연속 변화](/archive/applied-math-ii/06-systems/decoupling)에서 값을 바꿔 보자. 각 글은 마지막에 풀이를 접어 둔 연습문제가 있다.

## 1. 행렬과 연립방정식

- [행렬곱과 변환의 순서](/archive/applied-math-ii/01-matrices/matrix-product) — 행렬의 열과 곱의 순서를 좌표변환으로 읽는다.
- [소거법과 자유변수](/archive/applied-math-ii/01-matrices/elimination) — 해집합을 보존하며 미지수를 줄인다.
- [행렬식과 행 연산](/archive/applied-math-ii/01-matrices/determinant) — 행을 교환하거나 배수를 취할 때 부호와 크기를 추적한다.
- [역행렬과 크래머 공식](/archive/applied-math-ii/01-matrices/inverse) — 정사각행렬에서 모든 우변에 유일해가 있는 조건을 찾는다.

## 2. 벡터공간과 해의 구조

- [부분공간과 생성](/archive/applied-math-ii/02-spaces/subspaces) — 동차식의 해가 만드는 공간과 그 평행이동을 구별한다.
- [선형독립과 기저 좌표](/archive/applied-math-ii/02-spaces/basis) — 같은 다항식을 두 기저로 표현한다.
- [계수와 해공간의 차원](/archive/applied-math-ii/02-spaces/rank) — 계수행렬과 확대행렬을 비교해 해의 존재와 자유도를 판정한다.

## 3. 고유값과 대각화

- [고유값과 고유공간](/archive/applied-math-ii/03-spectrum/eigenvectors) — 행렬의 작용을 한 방향에서의 배율로 바꾼다.
- [복소 고유값과 고유값의 성질](/archive/applied-math-ii/03-spectrum/complex-spectrum) — 실수 고유방향이 없는 회전을 복소수로 나타낸다.
- [대각화와 행렬의 거듭제곱](/archive/applied-math-ii/03-spectrum/diagonalization) — 같은 행렬을 반복해서 곱한 결과를 한 번에 구한다.

## 4. 1계 미분방정식과 초기값

[미분방정식과 해의 의미](/archive/applied-math-ii/04-first-order/solutions)에서 식을 분류한 뒤 [초기값과 존재·유일성](/archive/applied-math-ii/04-first-order/initial-values)에서 초기점 근처의 해가 하나로 정해지는지 확인한다. 풀이법은 다음 특징으로 고른다. 한 식에 여러 방법이 가능하다.

- **변수별 곱**　$y'=g(x)h(y)$로 나뉘면 [변수분리](/archive/applied-math-ii/04-first-order/separation)를 쓴다. 나누기 전에 $h(y)=0$을 확인한다.
- **선형식**　$y'+P(x)y=Q(x)$로 정리되면 [적분인자로 곱의 미분](/archive/applied-math-ii/04-first-order/linear-factor)을 만든다.
- **두 미분항**　$M\,dx+N\,dy=0$에서는 [완전미분 판정](/archive/applied-math-ii/04-first-order/exact)을 위해 $M_y$와 $N_x$를 비교한다.
- **반복되는 조합**　$y/x$나 $Ax+By+C$가 보이거나 베르누이 꼴이라면 [치환으로 유형을 바꾼다](/archive/applied-math-ii/04-first-order/substitution).

## 5. 고계 선형 미분방정식

- [선형 연산자와 해공간](/archive/applied-math-ii/05-higher-order/solution-space) — 두 비동차해의 차가 동차해가 되는 이유를 밝힌다.
- [기본해와 론스키안](/archive/applied-math-ii/05-higher-order/wronskian) — 구해 둔 함수들이 해공간 전체를 생성하는지 판단한다.
- [계수 낮추기](/archive/applied-math-ii/05-higher-order/reduction) — 해 하나를 알고 있을 때 독립인 두 번째 해를 구한다.
- [특성방정식과 중근](/archive/applied-math-ii/05-higher-order/characteristic-roots) — 상수계수 동차식의 특성근으로 기본해를 만든다.
- [미정계수법과 공진](/archive/applied-math-ii/05-higher-order/undetermined) — 다항식·지수·삼각함수 입력에 맞는 후보를 정한다.
- [매개변수변환법](/archive/applied-math-ii/05-higher-order/variation) — 후보 선택이 어려울 때 기본해에서 특수해를 얻는다.
- [코시–오일러 방정식](/archive/applied-math-ii/05-higher-order/cauchy-euler) — 미분 횟수와 같은 차수의 거듭제곱이 붙은 식을 변환한다.

## 6. 연립 선형 미분방정식

[해벡터와 기본행렬](/archive/applied-math-ii/06-systems/fundamental-matrix)에서 $X'=A(t)X+F(t)$를 읽는 법을 익힌다. 그다음에는 상수행렬의 고유공간과 입력을 살핀다.

- **실수 고유값이 겹친다** — [실수 고유값과 부족한 고유벡터](/archive/applied-math-ii/06-systems/real-modes)에서 독립인 해를 채우는 방법을 찾는다.
- **실수 행렬에서 복소근이 나온다** — [복소 고유값에서 실수해 얻기](/archive/applied-math-ii/06-systems/complex-modes)에서 회전과 감쇠의 방향을 확인한다.
- **고유벡터가 기저를 이룬다** — [대각화로 연립방정식 분리하기](/archive/applied-math-ii/06-systems/decoupling)에서 좌표별로 1계 방정식을 푼다.
- **외부 입력이 있다** — [비동차계의 세 가지 해법](/archive/applied-math-ii/06-systems/forced-systems)을 같은 초기값 문제에 적용한다.

## 개념을 연결하는 세 가지 복습 문제

1. $Ax=b$의 두 해를 빼는 것과 $L[y]=g$의 두 해를 빼는 것은 무엇이 같을까?　[부분공간](/archive/applied-math-ii/02-spaces/subspaces) → [선형 연산자](/archive/applied-math-ii/05-higher-order/solution-space)
2. 매개변수변환법에서 나누는 행렬식이 왜 0이 아닐까?　[크래머 공식](/archive/applied-math-ii/01-matrices/inverse) → [론스키안](/archive/applied-math-ii/05-higher-order/wronskian) → [특수해 계산](/archive/applied-math-ii/05-higher-order/variation)
3. 고유값 1인 성분이 반복 곱셈에서는 그대로인데 연속시간에는 왜 증가할까?　[행렬의 작용](/archive/applied-math-ii/01-matrices/matrix-product) → [거듭제곱](/archive/applied-math-ii/03-spectrum/diagonalization) → [연속시간 해](/archive/applied-math-ii/06-systems/decoupling)

---

**참고 범위**　응용수학 II 강의자료와 D. G. Zill의 *Advanced Engineering Mathematics* 중 벡터공간(§7.6), 행렬(8장), 미분방정식(1–3장), 연립 선형계(10장)의 해당 절을 따른다. 각 글 끝의 절 번호는 강의자료에서 관련 주제를 다시 찾기 위한 표시다.
