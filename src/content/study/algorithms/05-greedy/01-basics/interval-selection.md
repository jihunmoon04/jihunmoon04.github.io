---
title: '5.3 겹치지 않는 구간 최대 선택 (Interval Selection)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '04'
summary: '활동 선택 문제에서 여러 탐욕 기준의 반례를 살피고, 가장 일찍 끝나는 활동을 고르는 Earliest-Finish-First 전략의 O(n log n) 알고리즘과 귀류법 증명을 정리합니다.'
updatedAt: 2026-12-04
tags: ['그리디', '활동 선택 문제', '구간 스케줄링']
---

강의실 하나를 여러 동아리가 쓰려 할 때, 각 활동의 시작 시각과 종료 시각이 주어진다면 하루에 **최대한 많은 활동**을 겹치지 않게 배정하려면 어떻게 골라야 할까? 이 고전적인 **겹치지 않는 구간 최대 선택(Maximum Non-overlapping Intervals)** 또는 **활동 선택 문제(Activity Selection Problem)**는 다음과 같이 정의된다.

- $n$개의 활동 집합 $A = \{a_1, a_2, \dots, a_n\}$이 주어지고, 각 활동 $a_i$는 반열린 구간 $[s_i, f_i)$ ($0 \le s_i < f_i < \infty$) 동안 진행된다.
- 두 활동 $a_i, a_j$의 시간 구간 $[s_i, f_i)$와 $[s_j, f_j)$가 겹치지 않으면($s_i \ge f_j$ 또는 $s_j \ge f_i$) 서로 **호환 가능(compatible)**하다고 한다.
- 목표는 서로 호환 가능한 활동들로 이루어진 부분집합 $S \subseteq A$ 가운데 **원소 수 $|S|$가 가장 큰 집합**을 찾는 것이다.

## 어떤 기준으로 고르면 실패하고, 무엇이 성공할까?

직관적으로 떠올릴 수 있는 네 가지 탐욕 전략과 그 결과를 비교해 보자.

| 후보 전략 | 선택 기준 | 최적해 보장 | 반례 |
| :--- | :--- | :---: | :--- |
| **가장 긴 구간 우선**<br>(Longest first) | $f_i - s_i$가 큰 순 | X | $[0, 10)$ 하나가 $[0, 3), [3, 6), [6, 9)$ 셋을 모두 막아 1개 vs 3개 |
| **가장 짧은 구간 우선**<br>(Shortest first) | $f_i - s_i$가 작은 순 | X | 짧은 $[4, 7)$이 양옆의 $[0, 5), [6, 11)$과 겹쳐 1개 vs 2개 |
| **가장 일찍 시작 우선**<br>(Earliest start first) | $s_i$가 작은 순 | X | $s=0$에 시작해 길게 뻗은 $[0, 10)$을 택하면 뒤의 $[1,3), [4,6), [7,9)$를 모두 놓침 |
| **가장 일찍 끝남 우선**<br>(Earliest finish first) | **$f_i$가 작은 순** | **O** | **항상 최적!** |

왜 **종료 시각 $f_i$가 가장 빠른 활동**을 고르는 것이 유리할까? 시작 시각이나 길이와 상관없이, 현재 선택이 끝나는 시각 $f_1$이 빠르면 빠를수록 **뒤에 남아 있는 가용 시간 $[f_1, \infty)$이 최대화**되기 때문이다. 뒤쪽에 남은 시간이 넓을수록 앞으로 넣을 수 있는 활동의 선택지도 결코 줄어들지 않는다.

## 알고리즘과 예제 추적

먼저 모든 활동을 종료 시각 $f_i$의 오름차순(비감소 순, $f_1 \le f_2 \le \dots \le f_n$)으로 정렬한다. 첫 번째 활동 $a_1$을 무조건 선택한 뒤, 정렬된 목록을 차례로 훑으면서 직전에 선택한 활동 $a_k$의 종료 시각 $f_k$ 이후에 시작하는($s_j \ge f_k$) 활동을 만날 때마다 $S$에 추가하고 $k \leftarrow j$로 갱신한다.

강의자료 p.19·22의 11개 활동 예제($a_1 = [1, 4)$, $a_2 = [3, 5)$, $a_3 = [0, 6)$, $a_4 = [5, 7)$, $a_5 = [3, 8)$, $a_6 = [5, 9)$, $a_7 = [6, 10)$, $a_8 = [8, 11)$, $a_9 = [8, 12)$, $a_{10} = [2, 13)$, $a_{11} = [11, 14)$)를 따라가 보자(이미 $f_i$ 오름차순으로 번호가 붙어 있다). 아래 도판에서 종료 시각 기준선 $f_k$가 오른쪽으로 이동하며 겹치는 활동을 건너뛰고 최대 집합을 고르는 과정을 확인할 수 있다.

![종료 시각 우선(EFF) 활동 선택 단계별 추적](./figures/interval-selection.html)

1. 초기 선택: 종료가 가장 빠른 **$a_1 = [1, 4)$** 선택 ($S = \{a_1\}, f_k = 4$).
2. $a_2 = [3, 5)$ ($s_2 = 3 < 4$), $a_3 = [0, 6)$ ($s_3 = 0 < 4$)는 겹쳐서 건너뛰고, **$a_4 = [5, 7)$** ($s_4 = 5 \ge 4$) 선택 ($S = \{a_1, a_4\}, f_k = 7$).
3. $a_5 = [3, 8)$, $a_6 = [5, 9)$, $a_7 = [6, 10)$은 모두 시작이 $7$보다 작아 건너뛰고, **$a_8 = [8, 11)$** ($s_8 = 8 \ge 7$) 선택 ($S = \{a_1, a_4, a_8\}, f_k = 11$).
4. $a_9 = [8, 12)$, $a_{10} = [2, 13)$은 건너뛰고, **$a_{11} = [11, 14)$** ($s_{11} = 11 \ge 11$) 선택.

최종적으로 크기 $4$인 최대 집합 **$S = \{a_1, a_4, a_8, a_{11}\}$**을 얻는다.

## 정당성 증명 (교환 논증과 귀류법)

종료 시각이 가장 빠른 활동을 $a_1$이라 할 때, 알고리즘의 정당성은 강의자료의 두 주장(Assertion 1, 2)으로 완성된다.

- **주장 1 (탐욕 선택 속성)**: *임의의 활동 집합 $A$에 대해, 종료 시각이 가장 빠른 $a_1$을 포함하는 최적해 $S$가 반드시 존재한다.*
  - **증명**: 임의의 최적해 $S'$를 잡고, $S'$ 안에서 종료 시각이 가장 빠른 활동을 $a_m$이라 하자. $a_m = a_1$이면 그대로 성립한다. 만약 $a_m \ne a_1$이라면 $a_1$이 $A$ 전체에서 가장 먼저 끝나므로 $f_1 \le f_m$이다. 그런데 $S' \setminus \{a_m\}$의 모든 활동은 $a_m$과 겹치지 않으므로 $f_m$ 이후에 시작하고, 따라서 $f_1$ 이후에도 시작하므로 $a_1$과도 겹치지 않는다. 그러므로 $S = (S' \setminus \{a_m\}) \cup \{a_1\}$ 역시 서로 호환 가능하며 크기가 $|S| = |S'|$인 최적해다.
- **주장 2 (최적 부분 구조)**: *$S$가 $a_1$을 포함하는 $A$의 최적해라면, $S^* = S \setminus \{a_1\}$은 $a_1$과 겹치지 않는 활동들의 집합 $A^* = \{a_i \in A \mid s_i \ge f_1\}$에 대한 최적해다.*
  - **증명 (귀류법)**: 만약 $A^*$에 $|S^*|$보다 원소가 더 많은 호환 집합 $S_{\text{better}}$가 존재한다면($|S_{\text{better}}| > |S^*|$), $S_{\text{better}}$의 모든 활동은 $f_1$ 이후에 시작하므로 $S_{\text{better}} \cup \{a_1\}$ 역시 호환 가능하다. 이때 $|S_{\text{better}} \cup \{a_1\}| = |S_{\text{better}}| + 1 > |S^*| + 1 = |S|$가 되어 $S$가 $A$의 최적해라는 사실에 모순된다.

주장 1과 주장 2를 남은 부분 집합 $A^*$에 귀납적으로 적용하면, 매번 가장 일찍 끝나는 호환 활동을 고르는 알고리즘이 항상 최대 크기의 집합을 반환함이 증명된다.

## 복잡도 분석

- $n$개의 활동을 종료 시각 $f_i$ 기준으로 정렬하는 데 **$O(n \log n)$** 시간이 든다.
- 정렬된 배열을 한 번 훑으며 $s_j \ge f_k$만 검사해 선택하는 데 **$O(n)$** 시간이 든다.
- 따라서 전체 시간 복잡도는 $O(n \log n + n) = \mathbf{O(n \log n)}$이다(이미 종료 시각 순으로 주어졌다면 $O(n)$).

## 강의자료 의사코드

```text
Input: A = {a_1, a_2, ..., a_n} with a_i = [s_i, f_i) for 0 <= s_i < f_i < infinity

1. Sort the activities so that f_1 <= f_2 <= f_3 <= ... <= f_{n-1} <= f_n.
2. S = {a_1};
3. k = 1;
4. for j = 2 to n
5.     if (s_j >= f_k)
6.         S = S U {a_j};
7.         k = j;
8. return S;
```

## 예시 코드 (C)

아래 코드는 활동들을 종료 시각 $f_i$ 오름차순으로 정렬한 뒤 직전 선택의 종료 시각 이후에 시작하는 활동만 채택하며, 본문의 11개 활동 예제에서 크기 `4`인 집합 `a1, a4, a8, a11`을 선택한다.

```c
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int id;
    int start;
    int finish;
} Activity;

/* 종료 시각 오름차순(동률 시 시작 시각·번호 순) 비교 */
static int cmp_finish_asc(const void *a, const void *b) {
    const Activity *x = (const Activity *)a;
    const Activity *y = (const Activity *)b;
    if (x->finish != y->finish) return (x->finish < y->finish) ? -1 : 1;
    if (x->start != y->start) return (x->start < y->start) ? -1 : 1;
    return x->id - y->id;
}

static int select_intervals(Activity acts[], int n, int chosen[], int chosen_cap) {
    if (n <= 0 || chosen_cap <= 0) return 0;
    qsort(acts, (size_t)n, sizeof(acts[0]), cmp_finish_asc);

    int count = 0;
    chosen[count++] = acts[0].id;
    int last_finish = acts[0].finish;

    for (int j = 1; j < n && count < chosen_cap; j++) {
        if (acts[j].start >= last_finish) {
            chosen[count++] = acts[j].id;
            last_finish = acts[j].finish;
        }
    }
    return count;
}

int main(void) {
    Activity acts[] = {
        { 1,  1,  4}, { 2,  3,  5}, { 3,  0,  6}, { 4,  5,  7},
        { 5,  3,  8}, { 6,  5,  9}, { 7,  6, 10}, { 8,  8, 11},
        { 9,  8, 12}, {10,  2, 13}, {11, 11, 14}
    };
    enum { N = (int)(sizeof(acts) / sizeof(acts[0])) };
    int chosen[N];

    int k = select_intervals(acts, N, chosen, N);
    printf("선택된 최대 활동 수: %d\n목록:", k);
    for (int i = 0; i < k; i++) {
        printf(" a%d", chosen[i]);
    }
    printf("\n");
    return 0;
}
```

**복습 문제.** 활동이 $[1, 5)$, $[2, 3)$, $[4, 8)$, $[3, 6)$, $[6, 9)$로 주어졌을 때, Earliest-Finish-First 알고리즘이 선택하는 활동들과 최대 개수는 얼마인가?

<details>
<summary>풀이 확인</summary>

종료 시각 오름차순으로 정렬하면 $[2, 3) \to [1, 5) \to [3, 6) \to [4, 8) \to [6, 9)$이다.
1. $[2, 3)$ 선택 ($f_k = 3$).
2. $[1, 5)$는 $s = 1 < 3$이라 탈락.
3. $[3, 6)$은 $s = 3 \ge 3$이므로 선택 ($f_k = 6$).
4. $[4, 8)$은 $s = 4 < 6$이라 탈락.
5. $[6, 9)$는 $s = 6 \ge 6$이므로 선택.

따라서 **$[2, 3),\; [3, 6),\; [6, 9)$** 총 **$3$개**를 선택한다.

</details>

---

**강의자료 5 p.19–22** · 활동 선택 문제 정의와 11개 활동 예제, 네 가지 후보 전략의 비교, `Earliest-finish-first`의 귀류법·교환 논증 증명 및 $O(n\log n)$ 의사코드.
