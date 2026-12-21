---
title: '5.7 서로소 집합 (Union-Find)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '04'
summary: '분할된 집합들을 역방향 트리로 관리하는 서로소 집합 자료구조의 세 연산(Makeset, Find, Union), 랭크 기반 합치기(O(log n))와 경로 압축을 결합한 O(α(n)) 분할 상환 복잡도를 정리합니다.'
updatedAt: 2026-12-04
tags: ['서로소 집합', 'Union-Find', 'Union by Rank', '경로 압축']
---

집합 $X$의 **분할(partition)**이란 공집합이 아닌 서로소 부분집합들의 모임으로, $X$의 모든 원소가 그중 **정확히 하나의 부분집합에만** 속하도록 나눈 것을 말한다(예: $X = \{1, 2, 3, 4, 5, 6\} \to \{\{1, 3, 5\},\; \{2\},\; \{4, 6\}\}$). **서로소 집합 자료구조(Disjoint-Set Data Structure)**, 흔히 **Union-Find 자료구조**는 이처럼 동적으로 합쳐지는 분할 집합들을 효율적으로 관리하기 위해 설계되었다.

## 기본 연산과 응용 분야

서로소 집합이 지원하는 핵심 연산은 다음 세 가지다.

- **`Makeset(x)`**: 원소 $x$ 하나만 포함하는 단일 원소 집합 $\{x\}$를 만든다.
- **`S = Find(x)`**: 원소 $x$가 어느 집합에 속해 있는지 판별해 그 집합의 **대표 원소(representative)**를 반환한다(두 원소 $x, y$가 같은 집합인지 보려면 `Find(x) == Find(y)`를 비교한다).
- **`Union(x, y)`** (또는 `Merge(x, y)`): $x$가 속한 집합과 $y$가 속한 집합을 하나로 합친다.

예를 들어 $U = \{a, b, c, d, e\}$에서 모든 원소에 `Makeset`을 호출하면 $\{a\}, \{b\}, \{c\}, \{d\}, \{e\}$가 되고, `Union(a, c)` 후 `{a, c}, {b}, {d}, {e}`, `Find(a)`는 `{a, c}`의 대표를 돌려주며, `Union(c, e)` 후 `{a, c, e}, {b}, {d}`가 된다.

이 자료구조는 그래프의 연결 성분 추적(간선 추가 시 사이클 여부 판별, **Kruskal의 최소 신장 트리(MST)** 알고리즘), **5.8절 마감 시간이 있는 작업 스케줄링**, 지형 해안선(shoreline) 계산, 원자 군집화, 영상 분석의 연결 성분 레이블링(connected component labeling) 등에 폭넓게 쓰인다.

## 역방향 트리 표현과 랭크 기반 합치기 (Union by Rank)

각 부분집합을 **역방향 트리(reversed tree)**로 표현하면, 모든 노드가 부모 노드를 가리키는 `parent(x)` 포인터를 갖고 트리의 **루트(root)만 자기 자신을 가리킨다(`parent(x) = x`)**. 루트가 곧 그 집합의 대표 원소다.

- **`Makeset(x)`**: `parent(x) := x; rank(x) := 0;` — 상수 시간 **$O(1)$**.
- **`Find(x)`**: `x == parent(x)`가 될 때까지 부모를 따라 루트까지 거슬러 올라간다 — 트리의 **$x$의 깊이(depth)**에 비례하는 **$O(\text{depth}(x))$** 시간.

여기서 `Union(x, y)`를 어떻게 구현하느냐에 따라 트리 높이가 극적으로 달라진다. 아래 표는 단순 합치기와 랭크 기반 합치기의 동작 방식과 최악 시간 복잡도를 비교한 것이다.

| `Union` 전략 | 동작 방식 | 최악 시간 (`Find`/`Union`) |
| :--- | :--- | :---: |
| **단순 합치기 (Old)** | 한쪽 루트를 무조건 다른 쪽 아래에 붙임 (큰 트리를 작은 트리 아래에 붙일 수 있음) | **$O(n)$** (사슬처럼 한 줄로 길어짐) |
| **랭크 기반 합치기 (Union by Rank)** | **랭크(rank)가 작은 트리의 루트를 랭크가 큰 트리의 루트 아래에** 붙임 | **$O(\log n)$** |

**랭크(`rank`)**는 단일 노드 트리에서 `0`으로 시작하며, **두 트리의 랭크가 같을 때만** 합친 뒤 새 루트의 랭크가 `1` 증가한다(작은 랭크 트리를 큰 랭크 루트에 붙이면 큰 트리의 높이가 늘어나지 않는다).

### 왜 최악 시간 복잡도가 $O(\log n)$일까?

*귀납법으로 "랭크가 $r$인 트리는 원소를 적어도 $2^r$개 가진다"는 사실을 증명할 수 있다.*
- **기저 ($r = 0$)**: 단일 노드 트리는 $2^0 = 1$개의 원소를 가진다.
- **귀납 단계**: 어떤 트리의 랭크가 $r$이 되려면, 그 직전에 랭크가 $r-1$인 두 트리가 합쳐져야만 한다. 귀납 가정에 의해 각 트리는 최소 $2^{r-1}$개의 원소를 가지므로 합쳐진 트리의 원소 수는 최소 $2^{r-1} + 2^{r-1} = 2^r$개다.

전체 원소가 $n$개라면 어떤 트리의 원소 수도 $n$을 넘을 수 없으므로 $2^r \le n \implies r \le \log_2 n$이다. 경로 압축이 없을 때 트리의 높이는 정확히 루트의 랭크와 같으므로, `Find`와 `Union`(2번의 `Find` + $O(1)$) 모두 최악 **$O(\log n)$** 시간에 수행된다.

예를 들어 `{A, B, C, D, E, F, G}`(초기 랭크 모두 `0`)에서 `union(A,D), union(B,E), union(C,F)`를 실행하면 랭크 `1`인 트리 `D^1(A^0), E^1(B^0), F^1(C^0)`와 `G^0`가 만들어진다. 이어서 `union(C,G)`는 `G^0`를 `F^1` 아래 붙여 랭크 `1`을 유지하지만, `union(E,A)`는 두 랭크 `1` 트리(`E^1`과 `D^1`)를 합치므로 `D^2`의 랭크가 `2`로 오른다. 마지막 `union(B,G)`는 `F^1`을 `D^2` 아래 붙여 랭크 `2`가 그대로 유지된다. 아래 도판의 단계 버튼을 눌러 각 `union` 연산마다 포레스트와 `parent`/`rank` 배열이 어떻게 변하는지, 그리고 이어서 `find(B)`에 경로 압축을 적용할 때 트리가 어떻게 평탄화되는지 추적해 보자.

![서로소 집합 Union by Rank와 경로 압축 단계별 추적](./figures/disjoint-sets-trace.html)

## 경로 압축(Path Compression)과 $O(\alpha(n))$ 분할 상환 시간

여기에 **경로 압축(path compression)**을 추가하면 속도가 사실상 상수 시간 수준까지 빨라진다. 아이디어는 간단하다. **`Find(x)`로 루트를 찾아가는 길에 거친 모든 노드들이 루트를 직접 가리키도록(`parent` 갱신) 연결을 납작하게 펴 주는 것**이다.

예를 들어 루트 `A^3` 아래 `E^2 → F^1 → I^0`와 `E^2 → G^1 → K^0` 경로가 있을 때, `find(I)`를 호출하면 `I`와 `F`의 부모가 모두 `A`로 바뀌고(`E`는 이미 `A`가 부모), 이어서 `find(K)`를 호출하면 `K`와 `G`의 부모까지 직접 `A`로 붙어 트리의 깊이가 급격히 줄어든다. (경로 압축을 써도 `rank` 값은 실제 높이가 아닌 **높이의 상한**으로 계속 유지하며 고치지 않는다.)

**랭크 기반 합치기(Union by Rank)**와 **경로 압축(Path Compression)**을 함께 사용하면 `Union`과 `Find` 연산을 **분할 상환 시간(amortized time) $O(\alpha(n))$**에 수행할 수 있음이 알려져 있다(증명 생략). 여기서 $\alpha(n)$은 폭발적으로 커지는 아커만 함수(Ackermann function) $A(k, k)$의 역함수이며, 강의자료 p.40은 입력 크기 $n$에 따른 $\alpha(n)$ 값의 규모를 다음과 같이 정리한다.

| 입력 크기 $n$ | $\alpha(n)$ | 규모 맥락 (강의자료 p.40) |
| :--- | :---: | :--- |
| $1 \le n \le 3$ | $1$ | 아주 작은 입력 |
| $4 \le n \le 7$ | $2$ | 작은 배열 |
| $8 \le n \le 61$ | $3$ | 중소 규모 데이터 |
| $62 \le n \le 2^{2^{65536}} - 3$ | $4$ | 현실 세계의 모든 데이터 포함 (우주 원자 수 $\approx 10^{80} \ll 2^{65536}$) |
| $> 2^{2^{65536}} - 3$ | $5$ | 이론적 영역 (물리적 메모리에 저장 불가) |

실제 물리적 우주에서 다룰 수 있는 어떤 입력 크기에서도 $\alpha(n) \le 4$이므로, 알고리즘 분석에서는 **$\alpha(n)$을 사실상 상수(effectively constant)**로 취급한다.

## 강의자료 의사코드

### 기본 연산 (`Makeset`, `Find`, `Union` — 강의자료 p.36, 38)

```text
Makeset(x) {
    parent(x) := x
    rank(x) := 0
}

Find(x) {                              // 반복문 버전
    while (x != parent(x))
        x := parent(x)
    return x
}

Union(x, y) {                          // 2 Find ops + O(1)
    x0 := Find(x)
    y0 := Find(y)
    if (x0 == y0)
        return
    if (rank(x0) > rank(y0))
        parent(y0) := x0
    else {
        parent(x0) := y0
        if (rank(x0) == rank(y0))
            rank(y0) := rank(y0) + 1
    }
}
```

### 경로 압축을 포함한 `Find` (강의자료 p.41)

```text
function Find(x) is                    // 재귀 버전 (가장 간결함)
    if x.parent != x then
        x.parent := Find(x.parent)
        return x.parent
    else
        return x
    end if
end function

function Find(x) is                    // 반복문 버전 (2-pass)
    root := x
    while root.parent != root do
        root := root.parent
    end while
    while x.parent != root do
        parent := x.parent
        x.parent := root
        x := parent
    end while
    return root
end function
```

## 예시 코드 (C)

아래 코드는 `parent[]`와 `rank[]` 배열로 서로소 집합을 관리하며, 본문 `{A..G}` 예제의 6번의 `union` 연산을 순서대로 실행해 최종 트리(루트 `D`, 랭크 `2`)를 확인한 뒤 경로 압축 `find_pc(&ds, 1)`(`B`의 인덱스 `1`)로 `parent[B]`가 `E`에서 `D`로 평탄화되는 모습을 출력한다.

```c
#include <stdio.h>

#define MAXN 32

typedef struct {
    int parent[MAXN];
    int rank[MAXN];
    int n;
} DisjointSet;

static void makeset_all(DisjointSet *ds, int n) {
    ds->n = n;
    for (int i = 0; i < n; i++) {
        ds->parent[i] = i;
        ds->rank[i] = 0;
    }
}

/* 경로 압축 없는 기본 Find (랭크·높이 성질 확인용) */
static int find_plain(const DisjointSet *ds, int x) {
    while (ds->parent[x] != x) {
        x = ds->parent[x];
    }
    return x;
}

/* 경로 압축을 포함한 Find (재귀 버전) */
static int find_pc(DisjointSet *ds, int x) {
    if (ds->parent[x] != x) {
        ds->parent[x] = find_pc(ds, ds->parent[x]);
    }
    return ds->parent[x];
}

/* 랭크 기반 합치기 (Union by Rank): 같은 랭크면 두 번째 루트 아래에 붙이고 랭크 +1 */
static void unite(DisjointSet *ds, int x, int y, int use_pc) {
    int x0 = use_pc ? find_pc(ds, x) : find_plain(ds, x);
    int y0 = use_pc ? find_pc(ds, y) : find_plain(ds, y);
    if (x0 == y0) return;

    if (ds->rank[x0] > ds->rank[y0]) {
        ds->parent[y0] = x0;
    } else {
        ds->parent[x0] = y0;
        if (ds->rank[x0] == ds->rank[y0]) {
            ds->rank[y0]++;
        }
    }
}

static void print_state(const DisjointSet *ds, const char *label) {
    printf("[%s]\n  원소:  ", label);
    for (int i = 0; i < ds->n; i++) printf(" %c", 'A' + i);
    printf("\n  parent:");
    for (int i = 0; i < ds->n; i++) printf(" %c", 'A' + ds->parent[i]);
    printf("\n  rank:  ");
    for (int i = 0; i < ds->n; i++) printf(" %d", ds->rank[i]);
    printf("\n");
}

int main(void) {
    DisjointSet ds;
    makeset_all(&ds, 7); /* 0=A .. 6=G */

    unite(&ds, 0, 3, 0); /* union(A, D) */
    unite(&ds, 1, 4, 0); /* union(B, E) */
    unite(&ds, 2, 5, 0); /* union(C, F) */
    unite(&ds, 2, 6, 0); /* union(C, G) */
    unite(&ds, 4, 0, 0); /* union(E, A) -> D^2 */
    unite(&ds, 1, 6, 0); /* union(B, G) -> D^2 아래 F^1 부착 */
    print_state(&ds, "Union by Rank 6회 직후 (압축 전)");

    int root = find_pc(&ds, 1); /* find(B): 경로 B -> E -> D를 B -> D로 압축 */
    printf("\nfind_pc(B) 대표 루트 = %c\n", 'A' + root);
    print_state(&ds, "find_pc(B) 경로 압축 직후");
    return 0;
}
```

**복습 문제.** 경로 압축 없이 **Union by Rank**만 사용했을 때, 원소 $n = 16$개로 만들 수 있는 트리의 최대 랭크(높이)는 얼마이며, 그러한 트리를 만드는 연산 예시의 핵심 규칙은 무엇인가?

<details>
<summary>풀이 확인</summary>

랭크 $r$인 트리는 최소 $2^r$개의 원소를 포함하므로 $2^r \le 16$에서 최대 랭크는 **$\log_2 16 = 4$**다. 이를 만들려면 단일 원소 $16$개를 둘씩 합쳐 랭크 $1$ 트리 $8$개를 만들고, 다시 둘씩 합쳐 랭크 $2$ 트리 $4$개 $\to$ 랭크 $3$ 트리 $2$개 $\to$ 최종 랭크 $4$ 트리 $1$개 순으로 **항상 같은 랭크의 두 트리를 합치면** 된다.

</details>

---

**강의자료 5 p.34–41** · 분할과 서로소 집합의 기본 연산, 역방향 트리와 Union by Rank($O(\log n)$) 귀납 증명, 경로 압축과 $\alpha(n)$ 분할 상환 시간.
