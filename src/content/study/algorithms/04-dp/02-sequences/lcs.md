---
title: '4.5 최장 공통 부분 수열 (LCS)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '01'
summary: '두 수열의 공통 부분 수열 중 가장 긴 길이를 O(mn) DP 표로 구하고, 방향 테이블 b[i,j]를 역추적해 실제 수열을 복원합니다.'
updatedAt: 2026-12-01
tags: ['동적 계획법', 'LCS', '수열 DP']
---

유전체 서열이나 문서 비교(diff)처럼 두 수열이 얼마나 비슷한지 재려면 공통으로 들어 있는 순서를 찾아야 한다. **부분 수열(subsequence)**은 원래 수열에서 몇 개의 원소를(하나도 안 빼도 됨) 지워 얻은 수열로, **연속할 필요는 없지만 순서는 유지**해야 한다.

예를 들어 $X = \langle A, B, C, B, D, A, B\rangle$, $Y = \langle B, D, C, A, B, A\rangle$일 때 $\langle B, C, B, A\rangle$와 $\langle B, D, A, B\rangle$는 둘 다 $X$와 $Y$의 **최장 공통 부분 수열(Longest Common Subsequence, LCS)**이다. 길이 $m$인 $X$의 부분 수열은 $2^m$개나 되므로 전부 나열해 비교할 수는 없다.

## 끝 문자가 같을 때와 다를 때

$X_i = \langle x_1, \dots, x_i\rangle$와 $Y_j = \langle y_1, \dots, y_j\rangle$를 각각 $X, Y$의 $i$번째, $j$번째 **접두사(prefix)**라 하고($X_0, Y_0$은 빈 수열), $Z = \langle z_1, \dots, z_k\rangle$를 $X_i$와 $Y_j$의 임의의 LCS라 하자. 마지막 원소 $x_i$와 $y_j$가 같은지에 따라 두 가지 경우가 나뉜다.

1. **$x_i = y_j$인 경우**: 반드시 $z_k = x_i = y_j$이며, 앞부분 $Z_{k-1}$은 $X_{i-1}$과 $Y_{j-1}$의 LCS다. (만약 $z_k$가 $x_i$와 다르다면 뒤에 $x_i$를 붙여 더 긴 공통 부분 수열을 만들 수 있어 모순이다.)
2. **$x_i \ne y_j$인 경우**: $x_i$와 $y_j$가 동시에 $Z$의 끝 문자가 될 수는 없다. 따라서 $Z$는 $X_{i-1}$과 $Y_j$의 LCS이거나, $X_i$와 $Y_{j-1}$의 LCS다.

$c[i, j]$를 **$X_i$와 $Y_j$의 LCS 길이**로 두면 다음과 같은 점화식을 얻는다.

$$
c[i, j] = \begin{cases}
0, & i = 0 \text{ 또는 } j = 0 \\
c[i-1, j-1] + 1, & i, j > 0 \text{ 이고 } x_i = y_j \\
\max\bigl(c[i-1, j],\; c[i, j-1]\bigr), & i, j > 0 \text{ 이고 } x_i \ne y_j
\end{cases}
$$

## 테이블 채우기와 실제 LCS 복원

빈 수열에 해당하는 0행과 0열을 $0$으로 초기화한 뒤, 위(`i-1, j`), 왼쪽(`i, j-1`), 왼쪽 위(`i-1, j-1`)가 먼저 계산되도록 행 우선 순서($i=1 \dots m$, $j=1 \dots n$)로 표를 채운다. 동시에 어느 방향에서 값을 가져왔는지 방향 표 $b[i,j]$(`↖`, `↑`, `←`)를 함께 저장해 둔다.

$X = \langle A, B, C, B, A\rangle$, $Y = \langle B, C, A, B\rangle$에 대해 표를 채우면 다음과 같다(동점이면 `↑` 우선).

| $i \backslash j$ | 0 ($\varepsilon$) | 1 ($B$) | 2 ($C$) | 3 ($A$) | 4 ($B$) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **0 ($\varepsilon$)** | 0 | 0 | 0 | 0 | 0 |
| **1 ($A$)** | 0 | `↑` 0 | `↑` 0 | `↖` 1 | `←` 1 |
| **2 ($B$)** | 0 | `↖` **1** | `←` 1 | `↑` 1 | `↖` 2 |
| **3 ($C$)** | 0 | `↑` 1 | `↖` **2** | `←` **2** | `↑` 2 |
| **4 ($B$)** | 0 | `↖` 1 | `↑` 2 | `↑` 2 | `↖` **3** |
| **5 ($A$)** | 0 | `↑` 1 | `↑` 2 | `↖` 3 | `↑` **3** |

오른쪽 아래 $(5, 4)$에서 화살표를 거슬러 올라가며 **`↖`를 만날 때만** 해당 문자를 기록한다.

$$
(5,4) \xrightarrow{\uparrow} (4,4)\;[\mathbf{B}] \xrightarrow{\nwarrow} (3,3) \xrightarrow{\leftarrow} (3,2)\;[\mathbf{C}] \xrightarrow{\nwarrow} (2,1)\;[\mathbf{B}] \xrightarrow{\nwarrow} (1,0)
$$

역추적을 뒤집어 정방향으로 출력하면 길이 3인 **`B C B`**를 얻는다(동점 분기에서 `←`를 택했다면 `B C A`가 된다).

## 복잡도 분석

- **표 채우기**: $(m+1)\times(n+1)$ 크기의 표 각 칸에서 상수 번만 비교하므로 시간과 공간 복잡도는 모두 **$O(mn)$**이다.
- **수열 복원**: `PRINT-LCS`는 호출마다 $i$ 또는 $j$가 최소 $1$씩 줄어들므로 **$O(m + n)$** 시간이 든다.

## 강의자료 의사코드 및 코드

### 의사코드 (p.35–36)

```text
LCS-LENGTH(X, Y)
1  m ← length[X]
2  n ← length[Y]
3  for i ← 1 to m
4      do c[i, 0] ← 0
5  for j ← 0 to n
6      do c[0, j] ← 0
7  for i ← 1 to m
8      do for j ← 1 to n
9          do if x_i = y_j
10             then c[i, j] ← c[i - 1, j - 1] + 1
11                  b[i, j] ← "↖"
12             else if c[i - 1, j] ≥ c[i, j - 1]
13                  then c[i, j] ← c[i - 1, j]
14                       b[i, j] ← "↑"
15                  else c[i, j] ← c[i, j - 1]
16                       b[i, j] ← "←"
17 return c and b

PRINT-LCS(b, X, i, j)
1  if i = 0 or j = 0
2      then return
3  if b[i, j] = "↖"
4      then PRINT-LCS(b, X, i - 1, j - 1)
5           print x_i
6  elseif b[i, j] = "↑"
7      then PRINT-LCS(b, X, i - 1, j)
8  else PRINT-LCS(b, X, i, j - 1)
```

### C 구현 (p.37–38, Neil Jones)

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define NEITHER 0
#define UP 1
#define LEFT 2
#define UP_AND_LEFT 3

char* LCS(char* a, char* b) {
    int n = strlen(a);
    int m = strlen(b);
    int** S;
    int** R;
    int ii, jj, pos;
    char* lcs;

    S = (int**)malloc((n + 1) * sizeof(int*));
    R = (int**)malloc((n + 1) * sizeof(int*));
    for (ii = 0; ii <= n; ++ii) {
        S[ii] = (int*)malloc((m + 1) * sizeof(int));
        R[ii] = (int*)malloc((m + 1) * sizeof(int));
    }

    for (ii = 0; ii <= n; ++ii) {
        S[ii][0] = 0; R[ii][0] = UP;
    }
    for (jj = 0; jj <= m; ++jj) {
        S[0][jj] = 0; R[0][jj] = LEFT;
    }

    for (ii = 1; ii <= n; ++ii) {
        for (jj = 1; jj <= m; ++jj) {
            if (a[ii - 1] == b[jj - 1]) {
                S[ii][jj] = S[ii - 1][jj - 1] + 1;
                R[ii][jj] = UP_AND_LEFT;
            } else {
                S[ii][jj] = S[ii - 1][jj - 1] + 0;
                R[ii][jj] = NEITHER;
            }
            if (S[ii - 1][jj] >= S[ii][jj]) {
                S[ii][jj] = S[ii - 1][jj];
                R[ii][jj] = UP;
            }
            if (S[ii][jj - 1] >= S[ii][jj]) {
                S[ii][jj] = S[ii][jj - 1];
                R[ii][jj] = LEFT;
            }
        }
    }

    ii = n;
    jj = m;
    pos = S[ii][jj];
    lcs = (char*)malloc((pos + 1) * sizeof(char));
    lcs[pos--] = '\0';

    while (ii > 0 || jj > 0) {
        if (R[ii][jj] == UP_AND_LEFT) {
            ii--; jj--;
            lcs[pos--] = a[ii];
        } else if (R[ii][jj] == UP) {
            ii--;
        } else if (R[ii][jj] == LEFT) {
            jj--;
        }
    }

    for (ii = 0; ii <= n; ++ii) {
        free(S[ii]); free(R[ii]);
    }
    free(S);
    free(R);
    return lcs;
}
```

**복습 문제.** $X = \langle A, B, C, B, D, A, B\rangle$, $Y = \langle B, D, C, A, B, A\rangle$에 대해 `LCS-LENGTH`를 적용했을 때 $c[7, 6]$은 얼마이며, 위 `PRINT-LCS` 규칙(`↑` 우선)은 어떤 수열을 출력하는가?

<details>
<summary>풀이 확인</summary>

최장 공통 부분 수열의 최대 길이는 **$4$**이다. 강의자료 p.35 표를 따라 `c[i-1, j] >= c[i, j-1]`일 때 `↑`를 선택하면 `(7,6) ↑ (6,6) ↖(A) (5,5) ↑ (4,5) ↖(B) (3,4) ← (3,3) ↖(C) (2,2) ↑ (1,2) ↑ (1,1) ← (1,0)`이 아니라 `(2,1)`에서 `↖(B)`를 만나므로 **`B C B A`**가 출력된다.

</details>

---

**강의자료 4 p.31–38** · LCS 정의(Cormen 16.3), 2가지 최적 부분 구조, `LCS-LENGTH` / `PRINT-LCS` 의사코드 및 C 구현. 본문의 $5\times 4$ 표는 직접 만든 예제다.
