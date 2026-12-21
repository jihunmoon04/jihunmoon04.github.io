---
title: '6.3 너비 우선 탐색 (BFS)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '04'
summary: '큐로 시작점 주변을 층별로 탐색하고, 처음 발견한 거리가 무가중치 최단 거리인 이유와 경로 복원법을 살펴봅니다.'
updatedAt: 2026-12-04
tags: ['BFS', '큐', '무가중치 최단 경로', '이분 그래프']
---

**너비 우선 탐색(Breadth-First Search, BFS)**은 시작점에서 가까운 정점부터 차례대로 넓혀 가며 방문하는 알고리즘이다. 모든 간선의 이동 비용이 같을 때(무가중치 그래프), 출발점에서 간선을 1번 건너 갈 수 있는 정점들을 먼저 다 보고, 그다음에 2번, 3번 건너 갈 수 있는 정점을 차례대로 확인한다. 따라서 어떤 정점을 **처음 발견한 순간의 간선 수**가 출발점에서의 최단 거리가 된다.

## 자연어로 보는 동작 순서

1. 출발점은 거리 $0$으로 정하고 대기열(큐)에 넣는다. 나머지 모든 정점은 아직 발견되지 않은 상태(거리 $\infty$)로 둔다.
2. 대기열 맨 앞에서 정점 하나를 꺼낸다.
3. 그 정점과 직접 연결된 이웃 중 아직 발견되지 않은 정점을 모두 찾아, 지금 꺼낸 정점의 거리에 $+1$을 기록하고 대기열 맨 뒤에 줄 세운다.
4. 대기열이 빌 때까지 2~3번을 반복한다. 끝났을 때도 거리가 $\infty$로 남은 정점은 출발점에서 갈 수 없는 정점이다.

## 큐에 넣는 순간 발견 처리하기

먼저 발견한 정점을 먼저 꺼내는 **선입선출(FIFO) 큐**가 위 층별 순서를 자동으로 보장한다. 특히 **큐에 넣기 직전에 거리를 기록(방문 표시)**하는 점이 중요하다. 6.2절 p.19의 스택 DFS처럼 꺼낼 때 표시하지 않고 넣을 때 표시하기 때문에, 여러 정점이 같은 이웃을 바라보더라도 그 이웃은 큐에 **딱 한 번만** 들어간다.

```text
BFS(G, s)
    d[v] ← ∞, parent[v] ← 없음  (모든 v)
    d[s] ← 0
    Q ← s가 들어 있는 큐
    while Q가 비어 있지 않으면
        u ← dequeue(Q)
        for each v in Adj[u]
            if d[v] = ∞
                d[v] ← d[u] + 1
                parent[v] ← u
                enqueue(Q, v)
    return d, parent
```

## 같은 그래프에서 DFS와 BFS 비교

[6.2절 DFS](/archive/algorithms/06-graphs/01-search-and-all-pairs/dfs)와 같은 무방향 그래프($AB, AC, BD, CD, DE, FG$)를 $A$에서 시작해 알파벳 순으로 살핀다. 아래 도판에서 큐의 내용이 층별로 어떻게 바뀌는지 확인할 수 있다.

![너비 우선 탐색(BFS) 실행 추적](./figures/bfs-trace.html)

아래 표는 큐에서 정점을 하나씩 꺼낼 때마다의 변화를 기록한 것이다. 각 행은 `꺼낸 정점`을 처리한 한 단계이며, 오른쪽 열은 그 단계에서 새로 발견해 거리를 기록한 정점과 처리 직후 큐에 남아 있는 대기 목록(왼쪽이 먼저 나옴)을 뜻한다.

| 꺼낸 정점 | 새로 발견한 정점과 거리 | 처리 후 큐 (다음에 꺼낼 순서) |
| :---: | :--- | :--- |
| $A$ | $B,C$ ($d=1$) | $B,C$ |
| $B$ | $D$ ($d=2$) | $C,D$ |
| $C$ | — (이미 모두 발견됨) | $D$ |
| $D$ | $E$ ($d=3$) | $E$ |
| $E$ | — | 비어 있음 |

DFS에서는 $C$의 부모가 $D$였지만, BFS에서는 $A$의 이웃을 먼저 발견하므로 $C$의 부모는 $A$다. $E$에서 부모를 따라가면 $E,D,B,A$이고, 뒤집으면 길이 $3$인 최단 경로 $A\to B\to D\to E$를 얻는다. 이웃 순서에 따라 $A\to C\to D\to E$도 선택될 수 있다. $F,G$는 $A$에서 도달할 수 없어 거리 $\infty$로 남는다.

## 처음 기록한 거리가 왜 최단 거리일까?

거리 $k$인 정점을 꺼낼 때 새 이웃은 $k+1$을 받아 큐의 뒤에 들어간다. 따라서 거리가 작은 층부터 처리된다. 최단 거리가 $k+1$인 정점 $v$에는 최단 경로상 거리 $k$인 직전 정점 $u$가 있다. 앞선 층의 거리가 맞다고 가정하면 $u$가 처리될 때까지 $v$를 발견하며, 그때 간선 $uv$를 붙인 길이는 $k+1$이다. $v$가 앞선 층에서 이미 발견되었다면 그 거리 역시 실제 경로 길이이므로 $v$의 최단 거리가 $k+1$이라는 가정에 어긋난다. 시작점의 거리 $0$부터 이 논리를 적용하면 모든 도달 가능한 정점에 대해 성립한다.

무방향 그래프에서는 $d[v]$의 홀짝으로 정점을 두 색으로 나눌 수도 있다. 각 연결 성분에서 BFS를 하고 모든 간선의 양 끝 색을 검사한다. 같은 색을 잇는 간선이 없다면 두 색이 이분할을 이룬다. 같은 색을 잇는 간선이 있다면 그 두 정점 사이의 BFS 트리 경로와 해당 간선이 함께 홀수 사이클을 만든다.

## 복잡도 분석

$n=|V|$, $m=|E|$일 때 전체 그래프를 탐색하는 데 인접 리스트는 **$O(n+m)$**, 인접 행렬은 **$O(n^2)$** 시간이 든다. 정점은 한 번씩만 큐에 들어가므로 거리·부모 배열과 큐에 쓰는 추가 공간은 **$O(n)$**이다. 간선마다 비용이 다르면 거리의 기준도 달라진다. 가중치가 모두 음이 아닌 경우에는 [다익스트라](/archive/algorithms/06-graphs/02-mst-and-shortest-paths/dijkstra)가 누적 비용을 기준으로 정점을 꺼낸다.

## 예시 코드 (C)

아래 코드는 인접 리스트와 선형 배열 큐를 이용해 본문과 같은 무방향 그래프($AB, AC, BD, CD, DE, FG$)에서 정점 $A$부터 BFS를 수행하고, 각 정점의 최단 거리 `dist[]`·`parent[]`와 $A \to E$ 최단 경로를 복원해 출력한다.

```c
#include <stdio.h>
#include <stdlib.h>

#define MAXV 100
#define INF (-1)

typedef struct EdgeNode {
    int y;                 /* 이웃 정점 인덱스 (0 = A) */
    struct EdgeNode *next; /* 다음 인접 노드 */
} EdgeNode;

typedef struct {
    EdgeNode *edges[MAXV];
    int nvertices;
} Graph;

static void free_graph(Graph *g) {
    for (int i = 0; i < g->nvertices; i++) {
        EdgeNode *p = g->edges[i];
        while (p != NULL) {
            EdgeNode *next = p->next;
            free(p);
            p = next;
        }
        g->edges[i] = NULL;
    }
}

/* 알파벳 오름차순으로 이웃을 방문하도록 정렬 삽입 */
static void insert_arc_sorted(Graph *g, int u, int v) {
    EdgeNode *node = (EdgeNode *)malloc(sizeof(EdgeNode));
    if (!node) {
        free_graph(g);
        fprintf(stderr, "메모리 할당 실패\n");
        exit(EXIT_FAILURE);
    }
    node->y = v;

    EdgeNode **cur = &g->edges[u];
    while (*cur != NULL && (*cur)->y < v) {
        cur = &(*cur)->next;
    }
    node->next = *cur;
    *cur = node;
}

static void add_undirected_edge(Graph *g, int u, int v) {
    insert_arc_sorted(g, u, v);
    insert_arc_sorted(g, v, u);
}

static void bfs(const Graph *g, int start, int dist[], int parent[]) {
    int queue[MAXV];
    int front = 0, rear = 0;

    for (int i = 0; i < g->nvertices; i++) {
        dist[i] = INF;
        parent[i] = -1;
    }

    /* 큐에 넣기 직전에 거리(방문 표시)를 기록해 중복 삽입을 막는다 */
    dist[start] = 0;
    queue[rear++] = start;

    while (front < rear) {
        int u = queue[front++];
        printf("꺼냄: %c (d=%d) -> 새로 발견:", 'A' + u, dist[u]);
        int found_any = 0;

        for (EdgeNode *p = g->edges[u]; p != NULL; p = p->next) {
            int v = p->y;
            if (dist[v] == INF) {
                dist[v] = dist[u] + 1;
                parent[v] = u;
                queue[rear++] = v;
                printf(" %c(d=%d)", 'A' + v, dist[v]);
                found_any = 1;
            }
        }
        if (!found_any) printf(" 없음");
        printf("\n");
    }
}

static void print_path(int start, int target, const int dist[], const int parent[]) {
    if (dist[target] == INF) {
        printf("%c -> %c: 도달 불가\n", 'A' + start, 'A' + target);
        return;
    }

    int path[MAXV];
    int len = 0;
    for (int cur = target; cur != -1; cur = parent[cur]) {
        path[len++] = cur;
    }

    printf("%c -> %c 최단 경로 (간선 %d개): ", 'A' + start, 'A' + target, dist[target]);
    for (int i = len - 1; i >= 0; i--) {
        printf("%c%s", 'A' + path[i], i > 0 ? " -> " : "\n");
    }
}

int main(void) {
    Graph g = { .nvertices = 7 };

    /* 0=A, 1=B, 2=C, 3=D, 4=E, 5=F, 6=G */
    add_undirected_edge(&g, 0, 1); /* AB */
    add_undirected_edge(&g, 0, 2); /* AC */
    add_undirected_edge(&g, 1, 3); /* BD */
    add_undirected_edge(&g, 2, 3); /* CD */
    add_undirected_edge(&g, 3, 4); /* DE */
    add_undirected_edge(&g, 5, 6); /* FG */

    int dist[MAXV], parent[MAXV];
    bfs(&g, 0, dist, parent);

    printf("\n정점 | 거리 | 부모\n");
    for (int v = 0; v < g.nvertices; v++) {
        if (dist[v] == INF) {
            printf("  %c  |  INF |  -\n", 'A' + v);
        } else {
            char p_ch = parent[v] >= 0 ? (char)('A' + parent[v]) : '-';
            printf("  %c  |   %2d |  %c\n", 'A' + v, dist[v], p_ch);
        }
    }

    print_path(0, 4, dist, parent); /* A -> E */
    print_path(0, 5, dist, parent); /* A -> F */

    free_graph(&g);
    return 0;
}
```

실행하면 $A, B, C, D, E$ 순으로 큐에서 꺼내며 `dist[E] = 3`과 최단 경로 `A -> B -> D -> E`를 출력하고, 분리된 성분의 $F, G$는 `INF`로 남는다.

**복습 문제.** 예제에 $BC$를 추가하면 $A$에서 시작한 BFS의 거리와 이분 그래프 판정은 어떻게 바뀌는가?

<details>
<summary>풀이 확인</summary>

$B,C$는 원래부터 거리 $1$이므로 추가 간선은 거리 표를 바꾸지 않는다. 그러나 $B,C$가 같은 색으로 칠해지며 $A\to B\to C\to A$가 길이 $3$인 사이클을 이루므로 이분 그래프 조건이 깨진다.

</details>

---

**강의자료 6 p.14–15, p.20–21, p.52** · 그래프 탐색 문제, 큐를 사용하는 BFS, BFS 트리와 최단 경로 트리. 층별 정당성 설명과 두 색 판정은 구현을 이해하기 위한 보충이다.
