---
title: '4.6 서열 정렬 (Gapped Alignment)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '02'
summary: '일치·불일치·공백(gap) 점수를 부여해 두 문자열의 전역 정렬 점수를 최대화하는 Gapped Alignment 점화식과 LCS와의 차이를 정리합니다.'
updatedAt: 2026-12-04
tags: ['동적 계획법', '서열 정렬', 'Gapped Alignment']
---

[4.5 최장 공통 부분 수열](/archive/algorithms/04-dp/02-sequences/lcs)은 두 수열에서 일치하는 문자 수만 셌다. 하지만 DNA 염기서열 비교처럼 실제 문제에서는 **치환(불일치)**과 **삽입·삭제(공백, gap `-`)**에 서로 다른 벌점을 매겨 두 서열의 유사도 점수를 최대화해야 할 때가 많다.

예를 들어 `A = ATCGGATCT`, `B = ACGGACT`에 대해 **일치(match) $+2$, 불일치(mismatch) $-1$, 공백(gap) $-2$** 점수를 적용하면 같은 두 문자열이라도 정렬 방식에 따라 총점이 크게 달라진다.

```text
정렬 1:  A T C G G A T _ C T     일치 5(+2), 불일치 1(-1), 공백 4(-2)  → 총점 1
         |   |   |       | |
         A - C - G G - A C T

정렬 2:  A T C G G A T C T       일치 6(+2), 불일치 1(-1), 공백 2(-2)  → 총점 7
         |   | | |     | |
         A - C G G - A C T
```

## LCS와 달라지는 경계 조건과 점화식

$S(i, j)$를 **접두사 $A_i = a_1\dots a_i$와 $B_j = b_1\dots b_j$를 정렬해 얻을 수 있는 최대 점수**라 하자.

마지막 열에 놓일 수 있는 조합은 세 가지뿐이다.
1. **$a_i$와 $b_j$를 맞댐** (대각선 $\nwarrow$): $S(i-1, j-1) + s(a_i, b_j)$, 여기서 $s(a_i, b_j)$는 $a_i = b_j$이면 $+2$, 다르면 $-1$.
2. **$A$ 쪽에 공백(`-`) 삽입** (왼쪽 $\leftarrow$): $b_j$를 `-`와 맞추므로 $S(i, j-1) - 2$.
3. **$B$ 쪽에 공백(`-`) 삽입** (위쪽 $\uparrow$): $a_i$를 `-`와 맞추므로 $S(i-1, j) - 2$.

가장 중요한 차이는 **경계($i=0$ 또는 $j=0$)**다. LCS에서는 빈 문자열과의 공통 길이가 $0$이었지만, 여기서는 빈 문자열과 길이 $j$인 문자열을 맞추려면 **$j$개의 공백이 반드시 들어가야** 하므로 $S(0, j) = -2j$, $S(i, 0) = -2i$가 된다.

$$
S(i, j) = \begin{cases}
-2j, & i = 0 \\
-2i, & j = 0 \\
\max\bigl\{S(i-1, j-1) + s(a_i, b_j),\; S(i, j-1) - 2,\; S(i-1, j) - 2\bigr\}, & i > 0,\; j > 0
\end{cases}
$$

## 작은 예제로 표 채우기

$A = \texttt{ATCG}$($m=4$), $B = \texttt{ACG}$($n=3$)에 대해 점수 표를 채워 보자.

| $i \backslash j$ | 0 ($\varepsilon$) | 1 ($A$) | 2 ($C$) | 3 ($G$) |
| :--- | ---: | ---: | ---: | ---: |
| **0 ($\varepsilon$)** | 0 | -2 | -4 | -6 |
| **1 ($A$)** | -2 | `↖` **2** | `←` 0 | `←` -2 |
| **2 ($T$)** | -4 | `↑` **0** | `↖` 1 | `↖` -1 |
| **3 ($C$)** | -6 | `↑` -2 | `↖` **2** | `←` 0 |
| **4 ($G$)** | -8 | `↑` -4 | `↑` 0 | `↖` **4** |

- $S(2, 2)$는 `T`와 `C`를 불일치($2 + (-1) = 1$)로 두는 편이 공백 하나를 넣는 두 후보($0 - 2 = -2$)보다 유리해 `1`이 된다.
- 반대로 $(4, 3)$에서 거슬러 올라가면 $(4,3)\xrightarrow{\nwarrow}(3,2)\xrightarrow{\nwarrow}(2,1)\xrightarrow{\uparrow}(1,1)\xrightarrow{\nwarrow}(0,0)$ 경로를 따라 **최적 정렬 `ATCG / A-CG`**, 최대 점수 **$4$**($2 - 2 + 2 + 2$)를 얻는다.

## 복잡도 분석

LCS와 마찬가지로 크기 $(m+1)\times(n+1)$ 표의 각 칸에서 대각선·위·왼쪽 세 후보만 비교하므로 시간과 공간 복잡도는 모두 **$O(mn)$**이다. 경로 역추적도 $O(m+n)$ 시간에 끝난다.

## 예시 코드 (C)

아래 코드는 점수 표 `S`와 방향 표 `R`을 함께 채운 뒤, `(m, n)`에서 `(0, 0)`으로 거슬러 올라가며 공백(`-`)을 포함한 두 정렬 결과를 복원한다.

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MATCH    2
#define MISMATCH (-1)
#define GAP      (-2)

#define DIAG 0
#define UP   1
#define LEFT 2

static int pair_score(char a, char b) {
    return (a == b) ? MATCH : MISMATCH;
}

void gapped_alignment(const char *a, const char *b) {
    int m = (int)strlen(a);
    int n = (int)strlen(b);
    int i, j;

    /* (m+1) x (n+1) 크기의 점수 표 S와 역추적 방향 표 R 할당 */
    int **S = (int **)malloc((m + 1) * sizeof(int *));
    int **R = (int **)malloc((m + 1) * sizeof(int *));
    for (i = 0; i <= m; i++) {
        S[i] = (int *)malloc((n + 1) * sizeof(int));
        R[i] = (int *)malloc((n + 1) * sizeof(int));
    }

    /* 경계 초기화: 빈 문자열과 길이 k 문자열의 정렬은 공백 k개가 필요 */
    S[0][0] = 0;
    R[0][0] = DIAG;
    for (i = 1; i <= m; i++) {
        S[i][0] = GAP * i;
        R[i][0] = UP;
    }
    for (j = 1; j <= n; j++) {
        S[0][j] = GAP * j;
        R[0][j] = LEFT;
    }

    /* 점화식에 따라 3방향(대각선·위·왼쪽) 후보 중 최댓값 선택 */
    for (i = 1; i <= m; i++) {
        for (j = 1; j <= n; j++) {
            int diag = S[i - 1][j - 1] + pair_score(a[i - 1], b[j - 1]);
            int up   = S[i - 1][j] + GAP;
            int left = S[i][j - 1] + GAP;

            S[i][j] = diag;
            R[i][j] = DIAG;
            if (up > S[i][j]) {
                S[i][j] = up;
                R[i][j] = UP;
            }
            if (left > S[i][j]) {
                S[i][j] = left;
                R[i][j] = LEFT;
            }
        }
    }

    /* (m, n)에서 역추적하여 정렬 문자열 복원 (최대 길이 m + n) */
    char *aligned_a = (char *)malloc((m + n + 1) * sizeof(char));
    char *aligned_b = (char *)malloc((m + n + 1) * sizeof(char));
    int len = 0;
    i = m;
    j = n;
    while (i > 0 || j > 0) {
        if (R[i][j] == DIAG) {
            aligned_a[len] = a[i - 1];
            aligned_b[len] = b[j - 1];
            i--;
            j--;
        } else if (R[i][j] == UP) {
            aligned_a[len] = a[i - 1];
            aligned_b[len] = '-';
            i--;
        } else {
            aligned_a[len] = '-';
            aligned_b[len] = b[j - 1];
            j--;
        }
        len++;
    }

    printf("score = %d\n", S[m][n]);
    for (i = len - 1; i >= 0; i--) putchar(aligned_a[i]);
    putchar('\n');
    for (i = len - 1; i >= 0; i--) putchar(aligned_b[i]);
    putchar('\n');

    free(aligned_a);
    free(aligned_b);
    for (i = 0; i <= m; i++) {
        free(S[i]);
        free(R[i]);
    }
    free(S);
    free(R);
}

int main(void) {
    /* 실행 결과: score = 4 / ATCG / A-CG */
    gapped_alignment("ATCG", "ACG");
    return 0;
}
```

**복습 문제.** 위와 같은 점수 체계(일치 $+2$, 불일치 $-1$, 공백 $-2$)에서 두 길이가 $1$인 문자열 `A`와 `T`를 정렬할 때, 불일치로 맞대는 것과 공백 두 개(`A- / -T`)를 쓰는 것 중 어느 쪽이 유리하며 점수 표 $S(1,1)$은 얼마인가?

<details>
<summary>풀이 확인</summary>

`A`와 `T`를 직접 맞대면 $S(0,0) + s(\texttt{A},\texttt{T}) = 0 + (-1) = \mathbf{-1}$점이다. 반면 공백을 두 번 쓰는 경우(`S(1,0)-2` 또는 `S(0,1)-2`)는 모두 $-2 - 2 = -4$점이다. 따라서 $S(1,1) = \max(-1, -4, -4) = \mathbf{-1}$로 불일치 한 번을 감수하는 쪽이 유리하다.

</details>

---

**강의자료 4 p.39** · The Gapped Alignment Problem의 점수 체계, 경계 조건($-2i, -2j$) 및 3방향 점화식. 본문의 `ATCG`/`ACG` 표, C 예시 코드 및 복습 문제는 점화식을 바탕으로 직접 구성했다.
