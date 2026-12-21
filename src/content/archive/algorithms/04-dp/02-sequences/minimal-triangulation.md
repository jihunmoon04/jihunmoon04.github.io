---
title: '4.8 볼록 다각형 최소 삼각분할 (Minimal Triangulation)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '04'
summary: '볼록 n각형의 교차하지 않는 대각선 길이 합을 최소화하는 문제를 부분 다각형 S_{i,s} 점화식으로 풀어 O(n³)에 해결합니다.'
updatedAt: 2026-12-04
tags: ['동적 계획법', '구간 DP', 'Minimal Triangulation']
---

볼록 $n$각형의 꼭짓점 $v_0, v_1, \dots, v_{n-1}$이 시계 방향으로 주어질 때, **서로 교차하지 않는 $n-3$개의 현(chord, 대각선)**을 그어 다각형을 삼각형들로 분할할 때 **선택한 현들의 총길이가 최소**가 되도록 만드는 문제다.

모든 삼각분할 경우의 수를 하나씩 세면 카탈란 수에 비례하는 지수 시간이 걸리므로, [4.3 행렬 연쇄 곱셈](/archive/algorithms/04-dp/01-foundations/matrix-chain)처럼 구간 크기를 늘려 가는 DP로 풀어야 한다.

## 부분 다각형 $S_{i, s}$와 세 가지 분할 케이스

부분 문제 **$S_{i, s}$**를 **꼭짓점 $v_i$에서 시작해 시계 방향으로 연속한 $s$개의 꼭짓점 $v_i, v_{i+1}, \dots, v_{i+s-1}$이 이루는 부분 다각형의 최소 삼각분할**이라 정의하자. 그리고 $C_{i, s}$를 $S_{i, s}$를 삼각분할하는 데 드는 최소 비용(내부 현 길이의 합)이라 둔다.

꼭짓점 수가 $s=2$(변 하나)이거나 $s=3$(이미 삼각형 하나)이면 새로 그을 현이 없으므로 $C_{i, 2} = C_{i, 3} = 0$이다.

이제 $s \ge 4$일 때, 밑변(또는 외곽 선분) $(v_i, v_{i+s-1})$을 포함하는 삼각형의 나머지 꼭짓점 **$v_{i+k}$ ($1 \le k \le s-2$)**를 하나 고른다고 생각하자. 선택에 따라 세 가지 모양이 나온다.

1. **$k = 1$**: 삼각형 $(v_i, v_{i+1}, v_{i+s-1})$을 만든다. 변 $(v_i, v_{i+1})$은 다각형의 외곽 변이므로 비용이 없고, 새 현 $(v_{i+1}, v_{i+s-1})$의 길이와 남은 부분 문제 $S_{i+1, s-1}$의 비용이 더해진다.
2. **$2 \le k \le s-3$**: 삼각형 $(v_i, v_{i+k}, v_{i+s-1})$을 만들며 **두 현 $(v_i, v_{i+k})$와 $(v_{i+k}, v_{i+s-1})$**이 모두 그어지고, 양쪽에 부분 문제 $S_{i, k+1}$과 $S_{i+k, s-k}$가 남는다.
3. **$k = s-2$**: 삼각형 $(v_i, v_{i+s-2}, v_{i+s-1})$을 만든다. 새 현 $(v_i, v_{i+s-2})$의 길이와 남은 부분 문제 $S_{i, s-1}$의 비용이 더해진다.

두 꼭짓점 사이의 현 길이를 돌려주는 함수 $D(v_p, v_q)$를 **"인접하지 않으면 선분 $(v_p, v_q)$의 길이, 인접하면 $0$"**으로 정의하면 위 세 가지 경우가 하나의 점화식으로 깔끔하게 합쳐진다.

$$
C_{i, s} = \begin{cases}
0, & s = 2 \text{ 또는 } 3 \\
\min_{1 \le k \le s-2}\bigl[C_{i, k+1} + C_{i+k, s-k} + D(v_i, v_{i+k}) + D(v_{i+k}, v_{i+s-1})\bigr], & s \ge 4
\end{cases}
$$

예를 들어 $C_{6,5}$는 $k=1, 2, 3$ 세 후보를 비교한다.
- $k=1$: $C_{6,2} + C_{7,4} + D(v_6, v_7) + D(v_7, v_{10})$ ($D(v_6,v_7)=0$)
- $k=2$: $C_{6,3} + C_{8,3} + D(v_6, v_8) + D(v_8, v_{10})$
- $k=3$: $C_{6,4} + C_{9,2} + D(v_6, v_9) + D(v_9, v_{10})$ ($D(v_9,v_{10})=0$)

## 테이블 채우기 순서와 오각형 예제

$C_{i,s}$는 크기가 $s$보다 작은 $C_{i, k+1}$과 $C_{i+k, s-k}$만 참조한다. 따라서 표의 가로축을 시작 꼭짓점 $i$, 세로축을 크기 $s$로 두면 **$s = 2, 3$ 행을 $0$으로 초기화한 뒤 $s = 4, 5, \dots, n$ 순서로 한 행씩 위로** 채워 나가면 된다. 목표 $C_{0, n}$을 구할 때는 $i + s \le n$인 칸들만 계산하면 충분하다.

실제 좌표로 볼록 오각형 $v_0(0,0),\; v_1(0,3),\; v_2(3,4),\; v_3(5,2),\; v_4(4,0)$을 예로 들어 보자. 인접하지 않은 다섯 대각선의 길이는 다음과 같다.

- $D(v_0, v_2) = \sqrt{3^2+4^2} = 5$, $\quad D(v_0, v_3) = \sqrt{29} \approx 5.39$
- $D(v_1, v_3) = \sqrt{26} \approx 5.10$, $\quad D(v_1, v_4) = \sqrt{4^2+3^2} = 5$
- $D(v_2, v_4) = \sqrt{17} \approx 4.12$

아래 도판에서 크기 $s=4 \to 5$ 순서로 부분 다각형의 대각선 후보를 비교하며 최소 삼각분할 비용 `9.12`가 선택되는 과정을 단계별로 확인할 수 있다.

![볼록 오각형 최소 삼각분할 DP 단계별 추적](./figures/minimal-triangulation.html)

$s = 4 \to 5$ 순으로 표를 채우면:

| $s \backslash i$ | 0 | 1 | 2 | 3 |
| :---: | :---: | :---: | :---: | :---: |
| **5** | **9.12** ($k=1$ 또는 $2$) | — | — | — |
| **4** | $5.00$ ($k=2$) | $4.12$ ($k=1$) | — | — |
| **3** | $0$ | $0$ | $0$ | — |
| **2** | $0$ | $0$ | $0$ | $0$ |

- $C_{0,4} = \min\bigl(D(v_1,v_3),\; D(v_0,v_2)\bigr) = \min(5.10,\; 5.00) = 5.00$ ($k=2$, 현 $(v_0,v_2)$)
- $C_{1,4} = \min\bigl(D(v_2,v_4),\; D(v_1,v_3)\bigr) = \min(4.12,\; 5.10) = 4.12$ ($k=1$, 현 $(v_2,v_4)$)
- $C_{0,5}$:
  - $k=1$: $0 + C_{1,4} + 0 + D(v_1,v_4) \approx 4.12 + 5 = \mathbf{9.12}$ (현 $(v_1,v_4), (v_2,v_4)$)
  - $k=2$: $0 + 0 + D(v_0,v_2) + D(v_2,v_4) \approx 5 + 4.12 = \mathbf{9.12}$ (현 $(v_0,v_2), (v_2,v_4)$)
  - $k=3$: $C_{0,4} + 0 + D(v_0,v_3) + 0 \approx 5 + 5.39 = 10.39$

최소 삼각분할 비용은 $5 + \sqrt{17} \approx \mathbf{9.12}$이다. 실제 현 집합을 복원하려면 각 $C_{i,s}$를 계산할 때 최솟값을 만든 $k$를 함께 저장해 두고, $s \ge 4$인 구간마다 $(v_i, v_{i+k})$와 $(v_{i+k}, v_{i+s-1})$ 중 인접하지 않은 현을 출력하며 $(i, k+1)$과 $(i+k, s-k)$로 재귀 호출하면 된다.

## 복잡도 분석

크기 $s = i \in \{4, \dots, n\}$인 행에는 $n - i + 1$개의 칸이 있고, 각 칸마다 $k$를 $1$부터 $i-2$까지 비교한다. 따라서 초기화 이후 전체 연산 횟수는 다음과 같다.

$$
\sum_{i=4}^{n} (n - i + 1)(i - 2) = n\sum_{i=4}^{n} i - \sum_{i=4}^{n} i^2 + O(n^2) = \frac{n^3}{2} - \frac{n^3}{3} + O(n^2) = \frac{n^3}{6} + O(n^2) = O(n^3).
$$

공간 복잡도는 $C_{i,s}$와 최적 $k$ 테이블을 저장하는 데 **$O(n^2)$**가 든다.

> **4.3 행렬 연쇄 곱셈과의 관계**: 행렬 $n-1$개를 곱하는 문제는 볼록 $n$각형의 삼각분할과 정확히 일대일 대응한다. 두 문제 모두 크기(또는 길이) 순으로 대각선/행 단위 채우기를 하며 $O(n^3)$ 시간, $O(n^2)$ 공간을 사용한다.

## 예시 코드 (C)

아래 코드는 크기 $s = 4 \dots n$ 순으로 비용 표 `C[i][s]`와 최적 분할점 `best_k[i][s]`를 채운 뒤, 재귀 호출로 실제 선택된 현(대각선)을 출력한다.

```c
#include <math.h>
#include <stdio.h>

#define MAXN 64
#define INF  1e18

typedef struct {
    double x, y;
} Point;

static double C[MAXN][MAXN + 1];
static int best_k[MAXN][MAXN + 1];

/* 인접한 두 꼭짓점이면 0, 아니면 선분 (v_p, v_q)의 길이 D(v_p, v_q) 반환 */
static double chord_len(const Point *v, int n, int p, int q) {
    int diff = (p - q + n) % n;
    if (diff <= 1 || diff == n - 1) return 0.0;
    return hypot(v[p].x - v[q].x, v[p].y - v[q].y);
}

/* S_{i, s}를 분할하는 데 사용한 내부 현을 재귀적으로 출력 */
static void print_chords(const Point *v, int n, int i, int s) {
    int k, p, q;
    if (s <= 3) return;

    k = best_k[i][s];
    p = i;
    q = (i + k) % n;
    if (chord_len(v, n, p, q) > 0.0) {
        printf("chord (v%d, v%d) length = %.2f\n", p, q, chord_len(v, n, p, q));
    }

    p = (i + k) % n;
    q = (i + s - 1) % n;
    if (chord_len(v, n, p, q) > 0.0) {
        printf("chord (v%d, v%d) length = %.2f\n", p, q, chord_len(v, n, p, q));
    }

    print_chords(v, n, i, k + 1);
    print_chords(v, n, (i + k) % n, s - k);
}

double minimal_triangulation(const Point *v, int n) {
    int i, s, k;

    /* 크기 2, 3인 부분 다각형은 새로 그을 현이 없으므로 비용 0 */
    for (i = 0; i < n; i++) {
        C[i][2] = 0.0;
        C[i][3] = 0.0;
    }

    /* s = 4..n 순서로 상향식(bottom-up) 테이블 채우기 */
    for (s = 4; s <= n; s++) {
        for (i = 0; i <= n - s; i++) {
            C[i][s] = INF;
            for (k = 1; k <= s - 2; k++) {
                double cost = C[i][k + 1] + C[i + k][s - k]
                            + chord_len(v, n, i, i + k)
                            + chord_len(v, n, i + k, i + s - 1);
                if (cost < C[i][s]) {
                    C[i][s] = cost;
                    best_k[i][s] = k;
                }
            }
        }
    }
    return C[0][n];
}

int main(void) {
    /* 본문 오각형 예제: min cost = 9.12, chord (v1, v4), chord (v2, v4) */
    Point pentagon[] = {{0, 0}, {0, 3}, {3, 4}, {5, 2}, {4, 0}};
    int n = (int)(sizeof(pentagon) / sizeof(pentagon[0]));

    double min_cost = minimal_triangulation(pentagon, n);
    printf("min cost = %.2f\n", min_cost);
    print_chords(pentagon, n, 0, n);
    return 0;
}
```

**복습 문제.** $n=6$인 볼록 육각형에서 $C_{0,6}$을 구할 때 크기 $s=4$ 행과 $s=5$ 행에서는 각각 몇 개의 칸을 채워야 하며, 각 칸마다 $k$ 후보는 몇 개씩 비교하는가?

<details>
<summary>풀이 확인</summary>

- **$s=4$ 행**: $i = 0, 1, 2$ 총 $6 - 4 + 1 = \mathbf{3}$개 칸($C_{0,4}, C_{1,4}, C_{2,4}$)을 채우며, 각 칸마다 $k \in \{1, 2\}$로 **$2$개** 후보를 비교한다.
- **$s=5$ 행**: $i = 0, 1$ 총 $6 - 5 + 1 = \mathbf{2}$개 칸($C_{0,5}, C_{1,5}$)을 채우며, 각 칸마다 $k \in \{1, 2, 3\}$으로 **$3$개** 후보를 비교한다.

</details>

---

**강의자료 4 p.42 & 보충자료(`4강-42_Minimal_Triangulation.pdf` p.1–7)** · 볼록 다각형 최소 삼각분할의 부분 문제 $S_{i,s}$, 3가지 분할 케이스, $C_{i,s}$ 점화식, $\frac{n^3}{6}+O(n^2)$ 복잡도 도출 및 $k$ 저장을 통한 해 복원. 본문의 오각형 좌표 예제와 C 예시 코드는 점화식을 바탕으로 직접 구성했다.
