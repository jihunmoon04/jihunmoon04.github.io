---
title: '5.4 시스템 내 총 시간 최소화 (Minimizing Total Time)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '01'
summary: '단일 서버가 n명의 고객을 순서대로 처리할 때 대기 시간과 서비스 시간의 총합을 최소화하는 Shortest-Job-First(SJF) 전략과 교환 논증 기반 귀류법 증명을 정리합니다.'
updatedAt: 2026-12-04
tags: ['그리디', '스케줄링', 'SJF']
---

미용사가 기다리는 손님 $n$명의 머리를 차례대로 자르거나, 공유 하드디스크가 대기 중인 $n$개의 입출력 요청을 하나씩 처리하는 상황을 생각해 보자.

양수의 처리 시간 집합 $T = \{t_1, t_2, \dots, t_n\}$이 주어졌을 때($t_i$는 $i$번째 고객의 예상 소요 시간), 모든 고객이 시스템에 머무는 **총 시간(대기 시간 + 서비스 시간의 합)**을 최소화하려면 어떤 순서로 서비스해야 할까?

## 왜 짧은 작업부터 처리해야 유리할까?

세 고객의 소요 시간이 $T = \{t_1, t_2, t_3\} = \{5, 10, 4\}$일 때, 가능한 모든 $3! = 6$가지 순열의 총 체류 시간을 직접 계산해 보자.

| 서비스 순서 | 각 고객의 완료 시각 합 (총 체류 시간) | 합계 |
| :--- | :--- | ---: |
| $[1, 2, 3]$ | $5 + (5 + 10) + (5 + 10 + 4)$ | 39 |
| $[1, 3, 2]$ | $5 + (5 + 4) + (5 + 4 + 10)$ | 33 |
| $[2, 1, 3]$ | $10 + (10 + 5) + (10 + 5 + 4)$ | 44 |
| $[2, 3, 1]$ | $10 + (10 + 4) + (10 + 4 + 5)$ | 43 |
| **$[3, 1, 2]$** | **$4 + (4 + 5) + (4 + 5 + 10)$** | **32** |
| $[3, 2, 1]$ | $4 + (4 + 10) + (4 + 10 + 5)$ | 37 |

가장 오래 걸리는 $2$번 고객($t_2 = 10$)을 맨 앞에 둔 $[2, 1, 3]$은 총 $44$나 걸리는 반면, 소요 시간이 가장 짧은 순($t_3 = 4 \le t_1 = 5 \le t_2 = 10$)으로 세운 **$[3, 1, 2]$는 최솟값 $32$**를 만든다.

그 이유를 수식으로 보면 바로 드러난다. 맨 먼저 처리되는 고객의 시간 $s_1$은 뒤에 기다리는 $n-1$명의 대기 시간에도 모두 포함되므로 전체 합에 $n$번 더해지는 반면, 마지막 고객의 시간 $s_n$은 자기 차례에 딱 $1$번만 더해진다. 따라서 **앞쪽에 배치할수록 가중치가 커지므로**, 가중치가 큰 자리에 작은 수를 놓아야 합이 최소가 된다.

## 단순 탐색과 그리디 접근의 복잡도

- **단순 방법 (Naïve approach)**: 가능한 모든 서비스 순열 $n!$가지를 일일이 나열해 총 시간을 비교하면 **$O(n!)$** 시간이 들어 실용적이지 못하다.
- **그리디 방법 (Shortest Job First, SJF)**: 소요 시간 $T$를 **오름차순(비감소 순, nondecreasing order)**으로 정렬해 그 순서대로 서비스한다. 정렬에만 시간이 걸리므로 전체 시간 복잡도는 **$O(n \log n)$**이다.

## 정당성 증명 (교환 논증과 귀류법)

*그리디 알고리즘이 항상 시스템 내 총 시간을 최소화하는 스케줄을 찾는가?*

임의의 최적 스케줄을 $S = [s_1, s_2, \dots, s_n]$이라 하자(여기서 $s_k$는 $k$번째로 서비스받는 고객의 소요 시간이다). 스케줄 $S$의 시스템 내 총 시간 $C(S)$는 다음과 같이 정리된다.

$$
\begin{aligned}
C(S) &= s_1 + (s_1 + s_2) + (s_1 + s_2 + s_3) + \dots + (s_1 + s_2 + \dots + s_n) \\
&= n \cdot s_1 + (n - 1) \cdot s_2 + \dots + 2 \cdot s_{n-1} + 1 \cdot s_n \\
&= \sum_{k=1}^{n} (n + 1 - k) \cdot s_k = (n + 1)\sum_{k=1}^{n} s_k - \sum_{k=1}^{n} k \cdot s_k.
\end{aligned}
$$

이제 귀류법을 위해 **최적 스케줄 $S$가 비감소 순서로 정렬되어 있지 않다**고 가정하자. 그러면 적어도 하나의 인접한 위치 $i$ ($1 \le i \le n - 1$)에 대해 $s_i > s_{i+1}$이 성립해야 한다.

이 두 인접한 작업 $s_i$와 $s_{i+1}$의 순서만 맞바꾼 새로운 스케줄 $S' = [s_1, s_2, \dots, s_{i+1}, s_i, \dots, s_n]$을 만들자. $S$와 $S'$는 원소의 구성이 같으므로 $(n+1)\sum_{k=1}^n s_k$ 항은 동일하며, $i$번째와 $(i+1)$번째를 제외한 나머지 항들도 모두 똑같아 서로 상쇄된다. 따라서 두 스케줄의 총 시간 차이는 다음과 같다.

$$
C(S) - C(S') = \bigl(i \cdot s_{i+1} + (i + 1) \cdot s_i\bigr) - \bigl(i \cdot s_i + (i + 1) \cdot s_{i+1}\bigr) = s_i - s_{i+1} > 0.
$$

즉 $C(S') < C(S)$가 되어 $S'$의 총 시간이 $S$보다 더 작다. 이는 $S$가 최적 스케줄이라는 가정에 **모순**이다. 그러므로 모든 최적 스케줄은 반드시 $s_1 \le s_2 \le \dots \le s_n$인 비감소 순서여야 하며, 소요 시간 오름차순 그리디 전략은 언제나 최적해를 보장한다.

## 예시 코드 (C)

아래 코드는 고객들의 소요 시간을 오름차순(SJF)으로 정렬한 뒤 누적 완료 시각을 더해 전체 시스템 내 총 시간을 계산한다. 본문 예제 `T = {5, 10, 4}`를 실행하면 순서 `[3(4), 1(5), 2(10)]`과 최소 총 시간 `32`를 출력한다.

```c
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int id;
    int duration;
} Customer;

/* 소요 시간 오름차순(동률 시 고객 번호 순) 비교 */
static int cmp_duration_asc(const void *a, const void *b) {
    const Customer *x = (const Customer *)a;
    const Customer *y = (const Customer *)b;
    if (x->duration != y->duration) return (x->duration < y->duration) ? -1 : 1;
    return x->id - y->id;
}

static long long minimize_total_time(Customer list[], int n) {
    qsort(list, (size_t)n, sizeof(list[0]), cmp_duration_asc);

    long long elapsed = 0;
    long long total_sum = 0;
    printf("서비스 순서: ");
    for (int i = 0; i < n; i++) {
        elapsed += list[i].duration;
        total_sum += elapsed;
        printf("고객%d(t=%d, 완료=%lld)%s",
               list[i].id, list[i].duration, elapsed,
               (i + 1 < n) ? " -> " : "\n");
    }
    return total_sum;
}

int main(void) {
    Customer customers[] = {
        {1,  5},
        {2, 10},
        {3,  4}
    };
    int n = (int)(sizeof(customers) / sizeof(customers[0]));

    long long total = minimize_total_time(customers, n);
    printf("시스템 내 최소 총 시간 = %lld\n", total);
    return 0;
}
```

**복습 문제.** 소요 시간이 $T = \{7, 2, 5, 3\}$인 네 고객을 최적 순서로 서비스할 때 시스템 내 총 시간과 평균 체류 시간은 각각 얼마인가?

<details>
<summary>풀이 확인</summary>

오름차순으로 정렬하면 $[2, 3, 5, 7]$이다. 각 고객의 완료 시각을 더하면 총 체류 시간은 $2 + (2+3) + (2+3+5) + (2+3+5+7) = 2 + 5 + 10 + 17 = \mathbf{34}$이고, 평균 체류 시간은 $34 / 4 = \mathbf{8.5}$다.

</details>

---

**강의자료 5 p.23–24** · 시스템 내 총 시간 최소화 문제 정의, $T=\{5, 10, 4\}$ 전수 탐색 비교, $O(n!)$ vs $O(n\log n)$ 및 인접 원소 교환을 이용한 귀류법 증명.
