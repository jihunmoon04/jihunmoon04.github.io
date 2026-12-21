---
title: '6.6 크루스칼 알고리즘 (Kruskal)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '02'
summary: '간선을 가중치 순서로 확인하고, 서로소 집합으로 사이클을 피하면서 최소 신장 트리를 만듭니다.'
updatedAt: 2026-12-04
tags: ['크루스칼', '최소 신장 트리', '서로소 집합', '그리디']
---

**크루스칼(Kruskal) 알고리즘**은 가중 무방향 그래프의 모든 정점을 **가장 적은 총비용으로 연결하는 신장 트리(MST)**를 찾는 탐욕(그리디) 알고리즘이다. 도로망 건설에 비유하면, 연결하려는 도시들을 처음에는 모두 따로 떨어져 있는 상태로 두고 **건설비가 가장 싼 도로 후보부터 차례대로 살펴보며, 이미 다른 길로 이어져 있지 않은 두 도시 묶음을 연결해 나가는 방식**이다.

## 자연어로 보는 동작 순서

1. 처음에는 정점 $n$개가 모두 각자 혼자만의 작은 트리(크기 1짜리 묶음)라고 생각한다. 아직 선택한 간선은 없다.
2. 그래프의 모든 간선을 가중치가 작은 것부터 큰 순서대로 정렬한다.
3. 정렬된 목록에서 간선 $(u, v)$를 하나씩 꺼내, 두 끝점 $u$와 $v$가 **이미 같은 묶음(트리)에 속해 있는지** 확인한다.
   - **서로 다른 묶음**이라면 이 간선을 채택하고 두 묶음을 하나로 합친다.
   - **이미 같은 묶음**이라면 $u$와 $v$ 사이에 이미 경로가 있다는 뜻이므로, 이 간선을 넣으면 사이클이 생긴다. 따라서 버리고 다음 간선으로 넘어간다.
4. 채택한 간선이 $n-1$개가 되면 모든 정점이 하나로 연결된 것이므로 즉시 멈춘다.

## 서로소 집합은 어떻게 관리하는가?

강의자료 p.38은 크루스칼 구현의 세 가지 핵심 질문 — **① 매 단계 포리스트를 어떻게 관리할 것인가? ② 두 트리를 어떻게 병합할 것인가? ③ 매 단계 최소 간선 $(u, v)$를 어떻게 고를 것인가?** — 을 제시한다.

③은 간선을 미리 가중치 오름차순으로 정렬해 두고 앞에서부터 하나씩 읽으면 해결된다. ①과 ②는 [5.7절의 서로소 집합(Union-Find)](/archive/algorithms/05-greedy/02-scheduling/disjoint-sets)이 맡는다. 각 트리는 하나의 집합으로 관리하며, `Find(u)`와 `Find(v)`가 서로 다른 대표자를 반환할 때만 간선을 채택하고 `Union(u, v)`로 합친다. 자료구조 내부의 대표자나 부모 포인터는 묶음을 판별하기 위한 정보일 뿐이므로, 실제 MST를 출력하려면 채택한 **원래 그래프의 간선**을 별도 배열에 저장해야 한다.

```text
KRUSKAL(V, E)
    A ← 빈 간선 집합
    각 정점 v에 대해 MakeSet(v)
    E를 가중치의 오름차순으로 정렬
    for each (u, v) in E
        if Find(u) ≠ Find(v)
            A에 (u, v)를 추가
            Union(u, v)
            if A의 간선 수가 |V| - 1이면 반복 종료
    return A
```

연결 그래프에서는 $n-1$개가 모이면 신장 트리가 완성된다. 비연결 그래프에서 간선을 모두 검사하면 연결 성분마다 MST가 하나씩 남아 **최소 신장 포리스트**가 된다.

## 강의자료의 네 정점 예제

강의자료 p.42의 테스트 그래프에는 정점 $\{0, 1, 2, 3\}$과 다섯 간선 $w(0,1)=10$, $w(0,2)=6$, $w(0,3)=5$, $w(1,3)=15$, $w(2,3)=4$가 있다. 아래 도판에서 단계 버튼을 누르면 어떤 간선이 채택되고 어떤 간선이 사이클 때문에 버려지는지 볼 수 있다.

![크루스칼(Kruskal) 알고리즘 단계별 추적](./figures/kruskal-trace.html)

아래 표는 가중치가 작은 간선부터 하나씩 검사한 기록이다. 각 행은 간선 하나를 검사한 순간을 나타내며, `결정`은 두 끝점이 같은 집합인지 확인해 내린 판단, `검사 후 정점 집합`은 그 시점의 서로소 집합 분할 상태를 뜻한다.

| 검사 순서 | 간선 | 가중치 | 결정 | 검사 후 정점 집합 |
| :---: | :---: | ---: | :--- | :--- |
| 1 | $(2,3)$ | 4 | 다른 두 집합을 합침 | $\{0\},\{1\},\{2,3\}$ |
| 2 | $(0,3)$ | 5 | $\{0\}$을 붙임 | $\{1\},\{0,2,3\}$ |
| 3 | $(0,2)$ | 6 | $0$과 $2$가 이미 연결되어 건너뜀 | $\{1\},\{0,2,3\}$ |
| 4 | $(0,1)$ | 10 | 마지막 두 집합을 합침 | $\{0,1,2,3\}$ |

간선 세 개가 모였으므로 $(1,3)$은 검사하지 않아도 된다. MST의 가중치 합은 $4+5+10=\mathbf{19}$다. $(0,2)$는 $(0,1)$보다 가볍지만, $(0,2)$를 채택할 차례에는 $0\to3\to2$ 경로가 이미 있다.

## 매번 선택한 간선이 왜 안전할까?

채택한 간선 $(u,v)$에 대해, 현재 $u$가 속한 트리의 정점 집합을 $S$로 둔다. 기존에 고른 간선은 모두 각자의 트리 안에 있으므로 컷 $(S,V\setminus S)$을 건너지 않는다. 만약 이 컷을 건너는 더 가벼운 간선이 있었다면 이미 먼저 검사했을 것이다. 서로소 집합은 합쳐지기만 하므로, 그 간선의 두 끝점이 지금 서로 다른 집합에 있다면 당시에도 서로 달랐어야 한다. 따라서 먼저 채택되었어야 한다는 모순이 생긴다. $(u,v)$는 이 컷의 가벼운 간선이고, [컷 정리](/archive/algorithms/06-graphs/02-mst-and-shortest-paths/mst-cut-property)에 의해 안전하다.

## 복잡도 분석

정점 수를 $n=|V|$, 간선 수를 $m=|E|$라 두자.
- 간선을 가중치 순으로 정렬하는 데 **$O(m\log m)$**, 집합 초기화에 $O(n)$ 시간이 든다.
- 단순 무방향 그래프에서는 간선 수가 최대 $\frac{n(n-1)}{2}$개를 넘지 않으므로 $m < n^2$이고, 따라서 $\log m < 2\log n = O(\log n)$이다. 강의자료 p.38의 질문 `O(E log E + E log V) = O(E log V)`는 바로 이 관계에서 나온다.
- 경로 압축(path compression)과 랭크 기반 합치기(union by rank)를 함께 쓰면, 최대 $m$번의 `Find`/`Union` 비용이 **$O(m\alpha(n))$** 상각 시간으로 줄어들어 간선 정렬 시간 $O(m\log n)$이 전체를 지배한다.
- 서로소 집합과 결과 간선 배열에는 $O(n)$ 공간이 든다. 입력 그래프의 간선 순서를 바꾸지 않으려면 정렬용 사본에 $O(m)$ 공간이 추가로 필요하다.

## 강의자료 C 구현 (p.39–42)

강의자료는 간선 배열과 `qsort`, 경로 압축 `find`, 랭크 기반 `Union`을 결합한 C 구현을 소개한다. 원본 간선 배열을 보존해야 한다면 정렬 전 사본을 만들고, 연결되지 않은 그래프도 처리하려면 반복 조건에 `i < graph->E` 검사를 함께 둔다.

```c
#include <stdio.h>
#include <stdlib.h>

struct Edge {
    int src, dest, weight;
};

struct Graph {
    int V, E;
    struct Edge *edge;
};

struct subset {
    int parent;
    int rank;
};

struct Graph *createGraph(int V, int E) {
    struct Graph *graph = (struct Graph *)malloc(sizeof(struct Graph));
    graph->V = V;
    graph->E = E;
    graph->edge = (struct Edge *)malloc(E * sizeof(struct Edge));
    return graph;
}

/* 경로 압축(path compression)으로 집합의 대표자 찾기 */
int find(struct subset subsets[], int i) {
    if (subsets[i].parent != i)
        subsets[i].parent = find(subsets, subsets[i].parent);
    return subsets[i].parent;
}

/* 랭크(union by rank)로 두 트리 합치기 */
void Union(struct subset subsets[], int x, int y) {
    int xroot = find(subsets, x);
    int yroot = find(subsets, y);

    if (subsets[xroot].rank < subsets[yroot].rank)
        subsets[xroot].parent = yroot;
    else if (subsets[xroot].rank > subsets[yroot].rank)
        subsets[yroot].parent = xroot;
    else {
        subsets[yroot].parent = xroot;
        subsets[xroot].rank++;
    }
}

/* qsort용 간선 가중치 오름차순 비교 함수 */
int myComp(const void *a, const void *b) {
    const struct Edge *a1 = (const struct Edge *)a;
    const struct Edge *b1 = (const struct Edge *)b;
    return a1->weight - b1->weight;
}

void KruskalMST(struct Graph *graph) {
    int V = graph->V;
    struct Edge *result = (struct Edge *)malloc((V - 1) * sizeof(struct Edge));
    int e = 0; /* 선택한 간선 수 */
    int i = 0; /* 정렬된 간선 배열 인덱스 */

    /* 1단계: 모든 간선을 가중치 오름차순으로 정렬 */
    qsort(graph->edge, graph->E, sizeof(graph->edge[0]), myComp);

    struct subset *subsets = (struct subset *)malloc(V * sizeof(struct subset));
    for (int v = 0; v < V; ++v) {
        subsets[v].parent = v;
        subsets[v].rank = 0;
    }

    /* 2단계: 간선 V-1개를 고를 때까지(또는 모든 간선을 볼 때까지) 순회 */
    while (e < V - 1 && i < graph->E) {
        struct Edge next_edge = graph->edge[i++];
        int x = find(subsets, next_edge.src);
        int y = find(subsets, next_edge.dest);

        if (x != y) {
            result[e++] = next_edge;
            Union(subsets, x, y);
        }
    }

    for (i = 0; i < e; ++i)
        printf("%d -- %d == %d\n", result[i].src, result[i].dest, result[i].weight);

    free(subsets);
    free(result);
}
```

**복습 문제.** 예제에서 $(1,3)$의 가중치를 $15$에서 $7$로 낮추면 MST는 어떻게 바뀌는가?

<details>
<summary>풀이 확인</summary>

$(2,3)$과 $(0,3)$을 선택하고 $(0,2)$는 건너뛴다. 이제 $(0,1)$보다 $(1,3)$을 먼저 검사하므로 $(1,3)$이 마지막 간선이 된다. 총비용은 $4+5+7=16$이다.

</details>

---

**강의자료 6 p.36, p.38–42** · 포리스트를 확장하는 선택 기준, 서로소 집합 구현과 `O(E log V)` 시간 분석, GeeksforGeeks C 구현 및 가중치가 주어진 네 정점 예제.
