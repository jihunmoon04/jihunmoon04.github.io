---
title: '4.10 부분합 문제 (Subset Sum)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '02'
summary: '정확히 합 L을 맞출 수 있는지 묻는 결정 문제(fill)와 용량 W 이하 최대 합을 구하는 최적화 문제(Subset Sum)를 0-1 배낭과 연결합니다.'
updatedAt: 2026-12-01
tags: ['동적 계획법', 'Subset Sum', 'NP-완전']
---

[4.9 0-1 배낭 문제](/archive/algorithms/04-dp/03-knapsack/knapsack-01)에서 물건마다 별도의 가치 $p_i$를 없애고 길이(또는 무게)만 남기면 **부분합 문제(Subset Sum)**가 된다. 강의자료에서는 이를 **결정 문제(Decision)** 형태와 **최적화 문제(Optimization)** 형태 두 가지로 차례로 다룬다.

## 1. 결정 문제 버전: 정확히 합 $L$을 만들 수 있는가?

양의 정수 길이 $l_1, l_2, \dots, l_n$을 가진 $n$개의 조각이 있을 때, 이 중 일부를 골라 **총합이 정확히 $L$이 되게 만들 수 있는지(TRUE / FALSE)** 판별하는 문제다.

재귀 함수 `fill(i, j)`를 "처음 $i$개 조각으로 합이 정확히 $j$인 부분집합이 존재하면 TRUE"로 두고 분할 정복으로 풀면, $i$번째 조각을 쓰는 분기와 안 쓰는 분기로 갈라져 $T(n) \le 2T(n-1)+d \implies \Theta(2^n)$ 지수 시간이 걸린다.

이를 불리언 테이블 $F(i, j)$로 바꾸면 중복 상태를 제거해 **$O(nL)$**에 풀 수 있다.

$$
F(i, j) = \begin{cases}
\text{FALSE}, & i = 0 \text{ 이고 } j \ne 0 \\
\text{TRUE}, & i = 0 \text{ 이고 } j = 0 \\
F(i-1, j) \;\lor\; \bigl((l_i \le j) \land F(i-1, j - l_i)\bigr), & i > 0
\end{cases}
$$

$L = 15$, $(l_1, \dots, l_7) = (1, 2, 2, 4, 5, 2, 4)$일 때 $F[i][j]$ 표를 채워 보면 다음과 같다(강의자료 p.54).

| $i$ ($l_i$) \ $j$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| **0 (—)** | T | F | F | F | F | F | F | F | F | F | F | F | F | F | F | F |
| **1 ($1$)** | T | T | F | F | F | F | F | F | F | F | F | F | F | F | F | F |
| **2 ($2$)** | T | T | T | T | F | F | F | F | F | F | F | F | F | F | F | F |
| **3 ($2$)** | T | T | T | T | T | T | F | F | F | F | F | F | F | F | F | F |
| **4 ($4$)** | T | T | T | T | T | T | T | T | T | T | F | F | F | F | F | F |
| **5 ($5$)** | T | T | T | T | T | T | T | T | T | T | T | T | T | T | T | F |
| **6 ($2$)** | T | T | T | T | T | T | T | T | T | T | T | T | T | T | T | **T** |
| **7 ($4$)** | T | T | T | T | T | T | T | T | T | T | T | T | T | T | T | **T** |

5번째 조각까지 쓰면 합 $0\dots 14$는 모두 만들 수 있지만 $15$는 불가능하고($F[5][15] = \text{F}$), 6번째 조각 $l_6 = 2$가 들어오는 순간 $F[5][13] = \text{T}$ 덕분에 $F[6][15] = \text{T}$가 된다.

## 2. 최적화 버전: Subset Sum과 0-1 배낭의 관계

이제 문제 형태를 조금 바꿔 보자. 양의 정수 집합 $\{w_1, \dots, w_n\}$과 양의 정수 $W$가 주어질 때,

$$
\sum_{i \in A} w_i \le W \quad \text{을 만족하면서} \quad \sum_{i \in A} w_i \quad \text{를 최대화하는 } A \subseteq \{1, \dots, n\}
$$

을 찾는 문제가 **Subset Sum(최적화 버전)**이다. 예를 들어 CPU에 유휴 사이클이 $W$만큼 남았고 각 작업이 $w_i$ 사이클을 소모할 때, 유휴 시간(낭비 사이클)을 최소화하도록 작업 집합을 고르는 상황이 여기에 해당한다.

두 문제의 정의를 나란히 놓아 보면 구조가 한눈에 들어온다.

| 문제 | 제약 조건 | 목적 함수 |
| :--- | :--- | :--- |
| **0-1 Knapsack** | $\sum_{i \in A} w_i \le W$ | $\max \sum_{i \in A} p_i$ |
| **Subset Sum** | $\sum_{i \in A} w_i \le W$ | $\max \sum_{i \in A} w_i$ |

Subset Sum은 0-1 배낭 문제에서 **모든 물건의 이득과 무게가 같은($p_i = w_i$) 특수한 경우**다. 따라서 다음 논리가 성립한다.

1. 만약 0-1 배낭 문제를 (입력 비트 길이에 대한) 다항 시간에 풀 수 있다면, $p_i = w_i$로 입력만 넘겨 Subset Sum도 다항 시간에 풀 수 있다.
2. 그런데 Subset Sum은 이미 **NP-완전(NP-complete)** 문제로 증명되어 있다.
3. 그러므로 0-1 배낭 문제 역시 **NP-완전**이며, $O(nW)$ 같은 의사 다항 시간 알고리즘은 존재하지만 입력 크기에 대한 진짜 다항 시간 알고리즘은 아직 발견되지 않았다.

## 강의자료 코드

### 분할 정복 `fill(i, j)` (p.52, $\Theta(2^n)$)

```c
int fill(int i, int j) {
    // l[i]: global variable
    if (i == 0) {
        if (j == 0) return TRUE;
        else return FALSE;
    }
    if (fill(i - 1, j))
        return TRUE;
    else if (l[i] <= j)
        return fill(i - 1, j - l[i]);
    return FALSE;
}
```

### DP 테이블 채우기 (p.53, $O(nL)$)

```c
F[0][0] = TRUE;
for (ll = 1; ll <= L; ll++) F[0][ll] = FALSE;
for (i = 1; i <= n; i++) {
    for (ll = 0; ll <= L; ll++) {
        F[i][ll] = F[i - 1][ll];
        if (ll - l[i] >= 0)
            F[i][ll] = F[i][ll] || F[i - 1][ll - l[i]];
    }
}
return F[n][L];
```

**복습 문제.** 작업 시간 집합 $\{w_1, \dots, w_5\} = \{7, 11, 14, 18, 25\}$와 CPU 유휴 사이클 $W = 40$이 주어졌을 때, 유휴 사이클을 최소화하는 작업 부분집합과 남는 유휴 사이클 수는 얼마인가?

<details>
<summary>풀이 확인</summary>

가능한 부분합 중 $40$ 이하에서 가장 큰 값을 찾아보면:
- $14 + 25 = 39$
- $7 + 14 + 18 = 39$
- $11 + 25 = 36$, $7 + 11 + 18 = 36$

합이 정확히 $40$이 되는 조합은 없으며(짝수/홀수 조합 확인: $40$을 만들려면 $25+14+1$(없음), $25+11+4$(없음), $18+14+8$(없음), $18+11+7=36$), 최대 부분합은 **$39$**다. 따라서 작업 집합 $\{14, 25\}$(또는 $\{7, 14, 18\}$)을 선택할 때 남는 유휴 사이클이 **$1$**로 최소가 된다.

</details>

---

**강의자료 4 p.51–56** · Exact Sum 결정 문제 `fill(i,j)`, $O(nL)$ DP 구현, Subset Sum 최적화 문제 및 0-1 배낭과의 NP-완전 관계.
