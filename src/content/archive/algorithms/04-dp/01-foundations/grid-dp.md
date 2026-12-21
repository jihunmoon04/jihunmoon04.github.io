---
title: '4.2 맨해튼 관광 문제 (Manhattan Tourist)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '03'
summary: '오른쪽과 아래로만 이동하는 가중치 격자에서 탐욕 선택이 실패하는 이유를 보고, DP로 최대 가중치 경로를 구하고 역추적합니다.'
updatedAt: 2026-12-04
tags: ['동적 계획법', 'Manhattan Tourist', '경로 복원']
---

출발점(source) $(0,0)$에서 도착점(sink) $(n,m)$까지 격자 도로를 따라 이동한다. 관광객은 **오른쪽(east) 또는 아래(south)로만** 움직일 수 있고, 각 도로 간선에는 그 길을 지날 때 얻는 관광 점수(가중치)가 적혀 있다. 총점이 가장 큰 경로는 어떻게 찾을까?

## 탐욕 선택이 실패하는 이유

다음과 같은 $2 \times 2$ 격자(정점 $3 \times 3$개)를 보자.

```
(0,0) ──5──▶ (0,1) ──9──▶ (0,2)
  │            │            │
  3            2            1
  ▼            ▼            ▼
(1,0) ──2──▶ (1,1) ──3──▶ (1,2)
  │            │            │
  4            6            1
  ▼            ▼            ▼
(2,0) ──1──▶ (2,1) ──8──▶ (2,2)
```

매 교차점에서 당장 점수가 큰 간선만 고르는 **탐욕(Greedy) 전략**을 쓰면 $(0,0)$에서 $5$, $(0,1)$에서 $9$를 따라 위쪽 테두리 끝 $(0,2)$까지 간 뒤, 남은 길인 오른쪽 테두리로 $(1,2)\to(2,2)$ 내려간다. 이때 총점은 $5+9+1+1 = \mathbf{16}$점이다.

하지만 $(0,1)$에서 $9$점 대신 $2$점 간선으로 내려가면 아래쪽의 $6$점과 $8$점 간선을 밟아 $5+2+6+8 = \mathbf{21}$점을 얻을 수 있다. 눈앞의 큰 값이 이후 선택지를 가둬 버리기 때문에, 부분 문제 전체를 평가해야 최적해를 얻는다.

## 최적 부분 구조와 점화식

$s_{i,j}$를 **$(0,0)$에서 $(i,j)$까지 이동하며 얻을 수 있는 최대 총점**이라 정의하자. $(i,j)$로 들어오는 바로 위 간선의 가중치를 $w^{\downarrow}_{i,j}$, 바로 왼쪽 간선의 가중치를 $w^{\rightarrow}_{i,j}$라 하면 내부 정점 $(i,j)$($i, j \ge 1$)로 들어오는 마지막 한 걸음은 위 또는 왼쪽 둘뿐이다.

위쪽 칸 $(i-1,j)$를 거쳐 $(i,j)$로 들어가는 어떤 경로든, 앞부분을 $(0,0)\to(i-1,j)$의 더 좋은 경로로 교체하면 전체 점수도 그만큼 커진다. 따라서 $(i,j)$의 최대 점수를 계산할 때는 각 직전 칸까지의 **최대 점수 $s_{i-1,j}$와 $s_{i,j-1}$만** 알면 충분하다.

$$
s_{i,j} = \begin{cases}
0, & i = 0,\; j = 0 \\
s_{i-1,0} + w^{\downarrow}_{i,0}, & j = 0,\; i \ge 1 \\
s_{0,j-1} + w^{\rightarrow}_{0,j}, & i = 0,\; j \ge 1 \\
\max\!\bigl(s_{i-1,j} + w^{\downarrow}_{i,j},\; s_{i,j-1} + w^{\rightarrow}_{i,j}\bigr), & i, j \ge 1
\end{cases}
$$

[4.1 월드 시리즈 우승 확률](/archive/algorithms/04-dp/01-foundations/world-series)에서는 두 분기의 확률을 더했지만, 여기서는 두 방향 중 하나의 실제 경로를 택해야 하므로 $\max$를 취한다.

## 테이블 채우기와 실제 경로 복원

기저 상태 $s_{0,0} = 0$에서 시작해 첫 행($i=0$)과 첫 열($j=0$)을 누적합으로 먼저 채운 뒤, 위($i-1,j$)와 왼쪽($i,j-1$)이 모두 준비된 순서(행 우선 또는 열 우선)로 내부 칸을 채운다. 아래 도판의 단계 버튼을 누르면 탐욕 선택이 `16`점에 갇히는 과정과 DP 테이블이 `21`점 경로를 찾아내는 과정을 비교할 수 있다.

![맨해튼 관광 문제의 탐욕 함정과 DP 최적 경로 추적](./figures/manhattan-tourist.html)

위 예제 격자의 최종 DP 테이블을 정리한 표는 다음과 같다.

| 행 $i$ ＼ 열 $j$ | 0 | 1 | 2 |
| :--- | ---: | ---: | ---: |
| **0** | $0$ | $5$ ($\leftarrow$) | $14$ ($\leftarrow$) |
| **1** | $3$ ($\uparrow$) | $7$ ($\uparrow$) | $15$ ($\uparrow$) |
| **2** | $7$ ($\uparrow$) | $13$ ($\uparrow$) | **21** ($\leftarrow$) |

- $s_{1,1} = \max(5+2,\; 3+2) = 7$ (위쪽 선택)
- $s_{1,2} = \max(14+1,\; 7+3) = 15$ (위쪽 선택)
- $s_{2,1} = \max(7+6,\; 7+1) = 13$ (위쪽 선택)
- $s_{2,2} = \max(15+1,\; 13+8) = \mathbf{21}$ (왼쪽 선택)

최대 점수 **21**을 구한 뒤 실제 경로를 출력하려면, 도착점 $(n,m)$에서 출발점으로 거슬러 올라간다. 표를 채울 때 어느 방향에서 왔는지 화살표를 기록해 두거나, 완성된 표에서 $s_{i,j} = s_{i-1,j} + w^{\downarrow}_{i,j}$인지 비교해 직전 칸을 찾으면 된다.

$$
(2,2) \xleftarrow{\leftarrow} (2,1) \xleftarrow{\uparrow} (1,1) \xleftarrow{\uparrow} (0,1) \xleftarrow{\leftarrow} (0,0)
$$

역추적 순서를 뒤집으면 최적 경로 $(0,0) \to (0,1) \to (1,1) \to (2,1) \to (2,2)$를 얻는다. 두 후보가 동점이라면 어느 쪽을 따라가도 또 하나의 최적 경로가 된다.

## 복잡도 분석

- **점수 표 계산**: 크기 $(n+1)\times(m+1)$인 격자의 각 정점마다 최대 두 후보만 비교하므로 시간과 공간 복잡도 모두 $O(nm)$이다(정확히는 $\Theta((n+1)(m+1))$).
- **경로 복원**: 역추적 한 번마다 $i$ 또는 $j$가 정확히 $1$씩 줄어들어 총 $n+m$번 이동하므로 $O(n+m)$ 시간이 든다.

## 강의자료 의사코드

```text
MANHATTANTOURIST(w_down, w_right, n, m)
1  s[0, 0] ← 0
2  for i ← 1 to n
3      s[i, 0] ← s[i - 1, 0] + w_down[i, 0]
4  for j ← 1 to m
5      s[0, j] ← s[0, j - 1] + w_right[0, j]
6  for i ← 1 to n
7      for j ← 1 to m
8          s[i, j] ← max( s[i - 1, j] + w_down[i, j],
9                         s[i, j - 1] + w_right[i, j] )
10 return s[n, m]
```

## 예시 코드 (C)

아래 코드는 본문의 $2 \times 2$ 격자 예제에서 탐욕 전략의 점수(`16`)와 DP 테이블 계산(`21`) 및 역추적 경로 `(0,0) -> (0,1) -> (1,1) -> (2,1) -> (2,2)`를 함께 계산해 출력한다.

```c
#include <stdio.h>

#define MAXN 8
#define MAXM 8

static long long greedy_tourist(int n, int m,
                                int w_down[][MAXM + 1], int w_right[][MAXM + 1]) {
    if (n < 0 || m < 0 || n > MAXN || m > MAXM) return -1;
    int r = 0, c = 0;
    long long score = 0;
    printf("탐욕 경로: (0,0)");
    while (r < n || c < m) {
        if (r == n) {
            score += w_right[r][++c];
        } else if (c == m) {
            score += w_down[++r][c];
        } else if (w_right[r][c + 1] >= w_down[r + 1][c]) {
            score += w_right[r][++c];
        } else {
            score += w_down[++r][c];
        }
        printf(" -> (%d,%d)", r, c);
    }
    printf(" | 총점 = %lld\n", score);
    return score;
}

static long long manhattan_dp(int n, int m,
                              int w_down[][MAXM + 1], int w_right[][MAXM + 1],
                              long long s[][MAXM + 1], char from[][MAXM + 1]) {
    if (n < 0 || m < 0 || n > MAXN || m > MAXM) return -1;
    s[0][0] = 0;
    from[0][0] = 'S';

    /* 첫 열과 첫 행의 누적합 계산 */
    for (int i = 1; i <= n; i++) {
        s[i][0] = s[i - 1][0] + w_down[i][0];
        from[i][0] = 'U'; /* 위쪽(Up)에서 내려옴 */
    }
    for (int j = 1; j <= m; j++) {
        s[0][j] = s[0][j - 1] + w_right[0][j];
        from[0][j] = 'L'; /* 왼쪽(Left)에서 옴 */
    }

    /* 내부 칸: 위쪽 후보 vs 왼쪽 후보 중 최댓값 선택 */
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            long long cand_up = s[i - 1][j] + w_down[i][j];
            long long cand_left = s[i][j - 1] + w_right[i][j];
            if (cand_up >= cand_left) {
                s[i][j] = cand_up;
                from[i][j] = 'U';
            } else {
                s[i][j] = cand_left;
                from[i][j] = 'L';
            }
        }
    }
    return s[n][m];
}

static void print_dp_path(int n, int m, char from[][MAXM + 1]) {
    int pr[MAXN + MAXM + 1], pc[MAXN + MAXM + 1], len = 0;
    int r = n, c = m;
    while (r > 0 || c > 0) {
        pr[len] = r;
        pc[len] = c;
        len++;
        if (from[r][c] == 'U') r--;
        else c--;
    }
    printf("DP 최적 경로: (0,0)");
    for (int i = len - 1; i >= 0; i--) {
        printf(" -> (%d,%d)", pr[i], pc[i]);
    }
    printf("\n");
}

int main(void) {
    const int n = 2, m = 2;
    /* 가로 간선 w_right[r][c]: (r, c-1) -> (r, c) */
    int w_right[MAXN + 1][MAXM + 1] = {
        {0, 5, 9},
        {0, 2, 3},
        {0, 1, 8}
    };
    /* 세로 간선 w_down[r][c]: (r-1, c) -> (r, c) */
    int w_down[MAXN + 1][MAXM + 1] = {
        {0, 0, 0},
        {3, 2, 1},
        {4, 6, 1}
    };

    greedy_tourist(n, m, w_down, w_right);

    long long s[MAXN + 1][MAXM + 1];
    char from[MAXN + 1][MAXM + 1];
    long long best = manhattan_dp(n, m, w_down, w_right, s, from);

    printf("\nDP 테이블 s[i][j]:\n");
    for (int i = 0; i <= n; i++) {
        for (int j = 0; j <= m; j++) {
            printf(" %2lld(%c)", s[i][j], from[i][j]);
        }
        printf("\n");
    }
    print_dp_path(n, m, from);
    printf("DP 최대 총점 = %lld\n", best);
    return 0;
}
```

**복습 문제.** 위 예제 격자에서 $(1,1)\to(1,2)$ 간선의 가중치만 $3$에서 $10$으로 바꾸면 최대 점수와 최적 경로는 어떻게 달라지는가?

<details>
<summary>풀이 확인</summary>

$s_{1,2}$의 왼쪽 후보가 $s_{1,1} + 10 = 7 + 10 = 17$이 되어 위쪽 후보($14+1=15$)보다 커진다. 그러나 $s_{2,2}$를 계산할 때 위쪽 후보는 $17 + 1 = 18$, 왼쪽 후보는 여전히 $13 + 8 = 21$이므로 최대 점수는 **21점**, 최적 경로도 $(0,0)\to(0,1)\to(1,1)\to(2,1)\to(2,2)$ 그대로 유지된다.

</details>

---

**강의자료 4 p.12–16** · Manhattan Tourist Problem의 정의, 탐욕 전략의 반례, 최적 부분 구조와 점화식, $O(nm)$ 표 계산 및 경로 복원. 본문의 $2\times 2$ 격자와 복습 문제는 직접 구성한 예제다.
