---
title: '5.8 서로소 집합으로 구현한 마감 스케줄링'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '05'
summary: '각 작업을 마감 시간 이내의 가장 늦은 빈 슬롯에 배치하는 아이디어와 서로소 집합(Union-Find)의 small(S) 포인터를 결합해, 마감 스케줄링을 O(n log n)에 해결하는 방법과 예제를 추적합니다.'
updatedAt: 2026-12-04
tags: ['그리디', '마감 스케줄링', '서로소 집합', 'Union-Find']
---

5.6절에서 본 마감 시간이 있는 단위 작업 스케줄링은 정렬된 연결 리스트로 실행 가능성을 매번 확인하면 $O(n^2)$ 시간이 걸렸다. 5.7절에서 배운 **서로소 집합(Union-Find)**을 활용하면 이 검증 병목을 없애 전체 시간 복잡도를 **$O(n \log n)$**까지 낮출 수 있다.

## 핵심 아이디어: 가능한 한 가장 늦은 빈 슬롯에 넣기

> **전략**: 작업을 이득 순으로 살펴보되, 현재 스케줄에서 **마감 시간을 넘기지 않는 범위 내에서 가능한 한 가장 늦은 시간 슬롯**에 배정한다.

앞선 슬롯은 마감이 촉박한 다른 작업들을 위해 아껴 두고, 뒤쪽의 여유 슬롯부터 채우는 것이다. 이때 어떤 작업의 마감 시간이 $d_i$라면 슬롯 $d_i$부터 왼쪽($d_i, d_i - 1, \dots, 1$)으로 거슬러 올라가며 **처음 만나는 빈 슬롯**을 즉시 찾아야 한다. 이미 차 있는 슬롯 구간을 한 칸씩 건너뛰지 않고 **단숨에 점프해서** 가장 가까운 빈 슬롯을 알려 주는 도구가 바로 서로소 집합이다.

## 알고리즘 절차와 `small(S)`의 역할

1. 작업을 **이득 $p_i$의 내림차순(non-increasing order)**으로 정렬한다.
2. 전체 작업 수 $n$과 최대 마감 시간 $d_{\max}$에 대해 **$m = \min(n, d_{\max})$**로 둔다. (작업이 총 $n$개뿐이므로 어떤 유효 스케줄도 슬롯 $n$개를 넘겨 쓸 필요가 없다.)
3. $0, 1, 2, \dots, m$을 각각 원소 하나로 갖는 **$m + 1$개의 서로소 집합**을 초기화한다. 각 집합 $S$에 대해 **`small(S)`**는 **$S$에 속한 정수 중 가장 작은 값**을 뜻한다(초기에는 `small({k}) = k`). 여기서 `0`은 "더 이상 왼쪽에 남은 빈 슬롯이 없음"을 알리는 보초(sentinel) 역할이다.
4. 정렬된 순서대로 각 작업 $i$에 대해 다음을 수행한다.
   - $\min(d_i, n)$이 속한 집합 $S = \text{Find}\bigl(\min(d_i, n)\bigr)$를 찾는다.
   - 만약 **$\text{small}(S) = 0$**이면 마감 이내의 슬롯 $1 \sim \min(d_i, n)$이 모두 찼다는 뜻이므로 작업을 **거절(reject)**한다.
   - 그렇지 않으면 **$k = \text{small}(S)$** 슬롯에 작업을 배정한다. 이제 슬롯 $k$가 채워졌으므로, 앞으로 $S$ 안의 어떤 슬롯으로 들어오는 질의든 $k-1$이 속한 집합으로 넘어가야 한다. 따라서 **$S$와 $\text{Find}(k - 1)$의 집합을 합친다(`Union`).**

랭크 기반 합치기(Union by Rank)를 함께 쓰면 `Union` 시 두 집합 중 어느 루트가 새 루트가 될지 달라지므로, 각 트리의 루트마다 `small[root]` 배열 값을 따로 유지하고 두 집합을 합칠 때 새 루트의 `small` 값을 $\text{small}(\text{Find}(k-1))$(즉 두 `small` 값의 최솟값)으로 갱신해 주면 된다. 그러면 경로 압축과 랭크 기반 합치기의 $O(\alpha(n))$ 성능을 그대로 유지한다.

## 9개 작업 예제 추적 (강의자료 p.44)

5.6절과 동일한 9개 작업($n = 9, d_{\max} = 6 \implies m = \min(9, 6) = 6$)으로 알고리즘을 한 단계씩 따라가 보자. 초기 집합은 $\{0\}, \{1\}, \{2\}, \{3\}, \{4\}, \{5\}, \{6\}$이다.

| 단계 | 작업 $(d_i, p_i)$ | 탐색 `Find(min(d, n))` | `small(S)` | 결정 및 집합 합치기 (`Union`) |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **작업 4** $(3, 120)$ | `Find(3)` $\to \{3\}$ | `3` | **슬롯 3 배정**, `{3}` + `{2}` $\to \{2, 3\}$ (`small=2`) |
| **2** | **작업 7** $(1, 115)$ | `Find(1)` $\to \{1\}$ | `1` | **슬롯 1 배정**, `{1}` + `{0}` $\to \{0, 1\}$ (`small=0`) |
| **3** | **작업 6** $(4, 105)$ | `Find(4)` $\to \{4\}$ | `4` | **슬롯 4 배정**, `{4}` + `{2, 3}` $\to \{2, 3, 4\}$ (`small=2`) |
| **4** | **작업 1** $(1, 100)$ | `Find(1)` $\to \{0, 1\}$ | `0` | **거절** (슬롯 1 이미 점유) |
| **5** | **작업 3** $(3, 90)$ | `Find(3)` $\to \{2, 3, 4\}$ | `2` | **슬롯 2 배정**, `{2, 3, 4}` + `{0, 1}` $\to \{0, 1, 2, 3, 4\}$ (`small=0`) |
| **6** | **작업 8** $(2, 85)$ | `Find(2)` $\to \{0, \dots, 4\}$ | `0` | **거절** (슬롯 1~2 모두 점유) |
| **7** | **작업 2** $(6, 80)$ | `Find(6)` $\to \{6\}$ | `6` | **슬롯 6 배정**, `{6}` + `{5}` $\to \{5, 6\}$ (`small=5`) |
| **8** | **작업 9** $(4, 50)$ | `Find(4)` $\to \{0, \dots, 4\}$ | `0` | **거절** (슬롯 1~4 모두 점유) |
| **9** | **작업 5** $(5, 40)$ | `Find(5)` $\to \{5, 6\}$ | `5` | **슬롯 5 배정**, `{5, 6}` + `{0, …, 4}` $\to \{0, \dots, 6\}$ (`small=0`) |

최종 슬롯 배치 결과를 확인해 보자.

- **슬롯 1**: 작업 7 ($p=115$, $d=1$)
- **슬롯 2**: 작업 3 ($p=90$, $d=3$)
- **슬롯 3**: 작업 4 ($p=120$, $d=3$)
- **슬롯 4**: 작업 6 ($p=105$, $d=4$)
- **슬롯 5**: 작업 5 ($p=40$, $d=5$)
- **슬롯 6**: 작업 2 ($p=80$, $d=6$)

선택된 작업 집합 $\{7, 3, 4, 6, 5, 2\}$는 5.6절과 완전히 같으며, 총이득 역시 $115 + 90 + 120 + 105 + 40 + 80 = \mathbf{550}$으로 일치한다(작업 3과 4의 마감이 모두 $3$이라 슬롯 2와 3의 순서만 바뀌었을 뿐 둘 다 유효하다).

## 복잡도 분석

- **이득 기준 내림차순 정렬**: **$O(n \log n)$**
- **초기화 ($m + 1$개 집합, $m \le n$)**: **$O(m) = O(n)$**
- **서로소 집합 연산**: 최대 $n$번의 작업 스캔마다 상수 번의 `Find`와 `Union`을 호출하므로 총 **$O(n \cdot \alpha(m)) = O(n \cdot \alpha(n))$**

5.7절에서 보았듯 $\alpha(n)$은 알고리즘 분석에서 사실상 상수이므로 서로소 집합 연산 비용은 사실상 $O(n)$에 불과하며, 지배 항은 정렬 비용인 **$O(n \log n)$**이 된다.

## 예시 코드 (C)

아래 코드는 서로소 집합의 루트마다 `small[root]` 포인터를 함께 유지해 마감 이내의 가장 늦은 빈 슬롯을 찾는 $O(n \log n)$ 마감 스케줄링 구현이다. 본문 p.44의 9개 작업 예제에서 슬롯 `1~6`에 작업 `7, 3, 4, 6, 5, 2`가 배정되고 총이득 `550`을 출력한다.

```c
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int id;
    int deadline;
    int profit;
} Job;

typedef struct {
    int *parent;
    int *rank;
    int *small; /* 각 집합의 가장 작은 슬롯 번호 (0은 빈 슬롯 없음 보초) */
} SlotDS;

static int cmp_profit_desc(const void *a, const void *b) {
    const Job *x = (const Job *)a;
    const Job *y = (const Job *)b;
    if (x->profit != y->profit) return (x->profit > y->profit) ? -1 : 1;
    if (x->deadline != y->deadline) return (x->deadline < y->deadline) ? -1 : 1;
    return x->id - y->id;
}

static void init_slots(SlotDS *ds, int m) {
    size_t sz = (size_t)(m + 1) * sizeof(int);
    ds->parent = (int *)malloc(sz);
    ds->rank   = (int *)malloc(sz);
    ds->small  = (int *)malloc(sz);
    if (!ds->parent || !ds->rank || !ds->small) {
        free(ds->parent);
        free(ds->rank);
        free(ds->small);
        fprintf(stderr, "메모리 할당 실패\n");
        exit(EXIT_FAILURE);
    }
    for (int i = 0; i <= m; i++) {
        ds->parent[i] = i;
        ds->rank[i] = 0;
        ds->small[i] = i;
    }
}

static void free_slots(SlotDS *ds) {
    free(ds->parent);
    free(ds->rank);
    free(ds->small);
}

static int find_slot(SlotDS *ds, int x) {
    if (ds->parent[x] != x) {
        ds->parent[x] = find_slot(ds, ds->parent[x]);
    }
    return ds->parent[x];
}

static void merge_slots(SlotDS *ds, int a_root, int b_root, int new_small) {
    if (a_root == b_root) {
        ds->small[a_root] = new_small;
        return;
    }
    if (ds->rank[a_root] > ds->rank[b_root]) {
        ds->parent[b_root] = a_root;
        ds->small[a_root] = new_small;
    } else {
        ds->parent[a_root] = b_root;
        if (ds->rank[a_root] == ds->rank[b_root]) {
            ds->rank[b_root]++;
        }
        ds->small[b_root] = new_small;
    }
}

static long long fast_deadline_scheduling(Job jobs[], int n, int slot_job[], int m) {
    qsort(jobs, (size_t)n, sizeof(jobs[0]), cmp_profit_desc);

    SlotDS ds;
    init_slots(&ds, m);
    for (int k = 1; k <= m; k++) slot_job[k] = 0;

    long long total_profit = 0;
    for (int i = 0; i < n; i++) {
        int query = (jobs[i].deadline < m) ? jobs[i].deadline : m;
        if (query <= 0) continue;

        int s_root = find_slot(&ds, query);
        int k = ds.small[s_root];
        if (k == 0) {
            printf("작업 %2d (d=%d, p=%3d) -> 거절\n",
                   jobs[i].id, jobs[i].deadline, jobs[i].profit);
            continue;
        }

        /* 슬롯 k에 작업 배정 후 S와 Find(k - 1) 집합 병합 */
        slot_job[k] = jobs[i].id;
        total_profit += jobs[i].profit;
        int prev_root = find_slot(&ds, k - 1);
        int updated_small = ds.small[prev_root];
        merge_slots(&ds, s_root, prev_root, updated_small);
        printf("작업 %2d (d=%d, p=%3d) -> 슬롯 %d 배정 (새 small=%d)\n",
               jobs[i].id, jobs[i].deadline, jobs[i].profit, k, updated_small);
    }

    free_slots(&ds);
    return total_profit;
}

int main(void) {
    Job jobs[] = {
        {1, 1, 100}, {2, 6,  80}, {3, 3,  90},
        {4, 3, 120}, {5, 5,  40}, {6, 4, 105},
        {7, 1, 115}, {8, 2,  85}, {9, 4,  50}
    };
    enum { N = (int)(sizeof(jobs) / sizeof(jobs[0])) };
    int dmax = 0;
    for (int i = 0; i < N; i++) {
        if (jobs[i].deadline > dmax) dmax = jobs[i].deadline;
    }
    int m = (N < dmax) ? N : dmax;
    int *slot_job = (int *)calloc((size_t)(m + 1), sizeof(int));
    if (!slot_job) {
        fprintf(stderr, "메모리 할당 실패\n");
        return EXIT_FAILURE;
    }

    long long total = fast_deadline_scheduling(jobs, N, slot_job, m);
    printf("\n슬롯별 배정 결과:\n");
    for (int k = 1; k <= m; k++) {
        printf("  슬롯 %d: 작업 %d\n", k, slot_job[k]);
    }
    printf("최대 총이득 = %lld\n", total);
    free(slot_job);
    return 0;
}
```

**복습 문제.** 위 서로소 집합 기반 알고리즘에서 $m$을 $d_{\max}$가 아니라 $\min(n, d_{\max})$로 잡는 이유는 무엇인가? (예: $n = 3$, 작업들의 마감 시간이 $d = \{1000, 1000, 1000\}$일 때를 생각해 보자.)

<details>
<summary>풀이 확인</summary>

작업이 총 $n$개뿐이므로 동시에 스케줄에 들어갈 수 있는 작업도 최대 $n$개다. 따라서 마감 시간이 $n$보다 큰 작업은 슬롯 $1 \sim n$의 범위 안에 놓더라도 마감 시간을 절대 어기지 않으며, 반대로 $m = d_{\max} = 1000$으로 잡으면 불필요하게 $O(d_{\max})$ 크기 배열을 초기화해 입력 크기 대비 의사 다항 시간으로 느려질 수 있다. $m = \min(n, d_{\max})$로 제한해야 초기화 비용이 항상 $O(n)$ 이내로 유지되어 전체 복잡도 **$O(n \log n)$**이 보장된다.

</details>

---

**강의자료 5 p.42–45** · 서로소 집합을 활용한 $O(n\log n)$ 마감 스케줄링 알고리즘, $m = \min(n, d_{\max})$ 및 `small(S)` 관리, 9개 작업 예제 추적.
