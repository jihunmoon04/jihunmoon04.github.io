---
title: '6.2 깊이 우선 탐색 (DFS)'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '03'
summary: '재귀와 스택으로 깊이 우선 탐색을 구현하고, 발견·종료 시각과 부모 정보를 사용해 연결 성분과 사이클을 찾습니다.'
updatedAt: 2026-12-04
tags: ['DFS', '스택', '연결 성분', '사이클']
---

**깊이 우선 탐색(Depth-First Search, DFS)**은 시작점에서 출발해 갈 수 있는 한 갈래를 끝까지 따라가 본 뒤, 더 이상 새로 방문할 곳이 없으면 직전 갈림길로 되돌아와 다른 갈래를 이어서 탐색하는 알고리즘이다. 미로에서 한 벽면을 따라 끝까지 들어갔다가 막다른 길에서 되돌아나오는 방식과 같다. 그래프 전체에서 도달 가능한 정점을 모두 찾거나, 연결 성분을 나누고 사이클 유무를 판별할 때 기본 도구로 쓴다.

## 자연어로 보는 동작 순서

1. 처음에는 모든 정점을 "아직 방문하지 않음"으로 둔다.
2. 방문하지 않은 시작 정점을 하나 골라 들어간다.
3. 현재 정점과 연결된 이웃 중 아직 방문하지 않은 정점이 있으면 그쪽으로 곧장 이동해 3번을 반복한다.
4. 연결된 이웃을 모두 확인했다면 현재 정점을 떠난 것으로 표시하고 바로 이전 정점으로 되돌아간다. 시작점까지 되돌아왔는데도 아직 방문하지 않은 다른 정점이 남아 있다면, 그 정점에서 2번부터 다시 시작한다.

## 발견 시각과 종료 시각

위 과정을 코드로 옮길 때는 정점 $u$에 처음 들어갈 때 **발견 시각** `entry[u]`를 기록하고, $u$의 이웃을 모두 확인하고 떠날 때 **종료 시각** `exit[u]`를 기록한다. 처음 발견한 이웃 $v$에는 `parent[v] = u`를 남겨 두면, 방문한 경로가 하나의 **탐색 트리**를 이룬다.

```text
DFS-ALL(G)
    모든 정점을 미발견으로 초기화하고 parent를 없음으로 둔다
    time ← 0
    for each s in V
        if s가 미발견이면
            VISIT(s)

VISIT(u)
    u를 발견 처리
    entry[u] ← ++time
    for each v in Adj[u]
        if v가 미발견이면
            parent[v] ← u
            VISIT(v)
    exit[u] ← ++time
```

출발점 하나에서의 도달 가능성만 필요하면 `VISIT(s)`를 한 번 수행한다. 그래프 전체를 탐색할 때는 미발견 정점에서 다시 시작한다. 무방향 그래프라면 이렇게 시작한 각 탐색 트리가 연결 성분 하나에 대응한다. 방향 그래프의 탐색 트리에는 시작점에서 간선 방향을 따라 도달한 정점이 들어간다.

## 예제 추적

[6.1절 예제](/archive/algorithms/06-graphs/01-search-and-all-pairs/graph-representation)의 무방향 간선 $AB, AC, BD, CD, DE, FG$를 사용한다. 시작점과 이웃은 모두 알파벳 순으로 확인한다. 아래 도판의 단계 버튼을 누르면 정점 방문, 탐색 트리 간선, 사이클을 이루는 역방향 간선이 어떻게 만들어지는지 따라갈 수 있다.

![깊이 우선 탐색(DFS) 실행 추적](./figures/dfs-trace.html)

아래 표는 탐색이 끝난 뒤 각 정점에 기록된 결과를 정리한 것이다. 각 행은 정점 하나를 뜻하며, `부모`는 그 정점을 처음 발견해 데려온 직전 정점(`—`는 새로 시작한 루트), `발견/종료 시각`은 전역 카운터 `time`이 증가한 순서 번호다.

| 정점 | 부모 | 발견 시각 | 종료 시각 |
| :---: | :---: | ---: | ---: |
| $A$ | — | 1 | 10 |
| $B$ | $A$ | 2 | 9 |
| $D$ | $B$ | 3 | 8 |
| $C$ | $D$ | 4 | 5 |
| $E$ | $D$ | 6 | 7 |
| $F$ | — | 11 | 14 |
| $G$ | $F$ | 12 | 13 |

$A$에서 $B$와 $D$를 차례대로 발견한 뒤, $D$에서 $C$로 들어간다. $C$의 이웃인 $A$와 $D$는 이미 발견되었으므로 $D$로 돌아가 $E$를 탐색한다. 첫 탐색이 끝나면 미발견 정점 $F$에서 새 트리가 시작된다. $D$의 구간 $[3,8]$ 안에 자손 $C$와 $E$의 구간이 들어가는 이유는 부모 호출이 자식 호출이 모두 끝난 뒤 종료되기 때문이다. 발견 순서는 $A,B,D,C,E,F,G$이고, 종료 순서는 $C,E,D,B,A,G,F$다.

## 스택 구현, 중복 삽입, 사이클 판별

강의자료 p.19는 재귀 대신 명시적 스택을 쓰는 추상 구현도 함께 다룬다. 긴 경로에서는 재귀 깊이가 정점 수만큼 늘어날 수 있으므로 스택을 쓰면 호출 스택 한계를 피할 수 있다. 다만 스택 구현은 **스택에서 꺼낼 때(`Pop`)** 방문 표시를 하므로, 아직 꺼내지 않은 미방문 정점이 다른 이웃에 의해 스택에 여러 번 들어갈 수 있다(나중에 꺼낼 때 이미 방문했으면 건너뛴다).

p.19 슬라이드의 네 가지 질문에 답하면 두 구현의 비용 구조가 선명해진다.
- **비연결 그래프일 때**: 한 시작점 `s`만 넣으면 연결된 성분 하나만 탐색하므로, 외부 반복문으로 미방문 정점을 하나씩 찾아 `Push`해야 전체를 돈다.
- **전체 탐색을 지배하는 연산**: 모든 정점의 인접 목록을 훑으며 이웃을 확인하는 간선 스캔이 지배한다.
- **미방문 상태에서 스택에 몇 번 push되는가**: `Pop` 시점에 방문 표시를 하는 p.19 스택 DFS에서는 어떤 정점 $u$가 스택에서 꺼내지기 전까지 최대 $\deg(u)$번까지 중복 push될 수 있다(반면 넣기 전에 표시하면 1번만 들어간다).
- **전체적으로 각 간선은 몇 번 접근되는가**: 무방향 그래프의 인접 리스트라면 양 끝점에서 한 번씩 총 $2|E|$번 확인한다.

- **단순 무방향 그래프 사이클 판별**: 이미 발견한 이웃이 현재 정점의 부모가 아니면 사이클이 존재한다. 예제에서는 $C$가 부모 $D$ 이외의 기발견 정점 $A$를 만나 $A\to B\to D\to C\to A$ 사이클을 확인한다.
- **방향 그래프 사이클 판별**: 이웃이 아직 종료되지 않아 현재 호출 스택에 있을 때 사이클을 찾은 것이다. 이미 종료한 정점으로 향하는 간선도 생길 수 있으므로 발견 여부에 더해 종료 여부를 확인한다.

## 복잡도 분석

$n=|V|$, $m=|E|$라 두자. 인접 리스트에서는 정점을 한 번씩 방문하고 간선 항목을 한 번씩 읽는다. 무방향 그래프에서 항목이 $2m$개이므로 전체 시간은 **$O(n+m)$**이다. 인접 행렬에서는 방문할 때마다 길이 $n$인 행을 훑어 전체 시간이 **$O(n^2)$**이다. 그래프 저장 공간을 제외하면 부모·시각 배열과 스택에 **$O(n)$** 공간을 쓴다.

## 강의자료 C 구현 (p.17–18)

강의자료 p.17–18은 정점 번호를 `1`부터 `nvertices`까지 매기는 인접 리스트(`edgenode`, `graph`) 위에서 재귀 `dfs`를 정의한다(C11 예약 식별자 규칙에 따라 슬라이드의 태그 이름 앞 밑줄 `_`과 `<time.h>`의 `time`과 겹치는 카운터 이름은 각각 `edgenode`/`graph`, `dfs_time`으로 표기했다). 아래 코드는 본문 예제의 정점 $A\sim G$(`1..7`)와 무방향 간선 $AB, AC, BD, CD, DE, FG$를 오름차순으로 연결해 발견·종료 시각과 역방향 간선(사이클 후보)을 그대로 재현한다.

```c
#include <stdio.h>
#include <stdlib.h>

#define MAXV 100
#define TRUE 1
#define FALSE 0

typedef struct edgenode {
    int y;                  /* 인접 정점 번호 (1..nvertices) */
    int weight;             /* 간선 가중치 (무가중치는 1) */
    struct edgenode *next;  /* 다음 인접 간선 포인터 */
} edgenode;

typedef struct graph {
    /* 정점 번호는 0이 아니라 1부터 시작한다. */
    edgenode *edges[MAXV + 1]; /* 정점별 인접 리스트 머리 포인터 */
    int degree[MAXV + 1];      /* 각 정점의 진출 차수 */
    int nvertices;             /* 그래프의 정점 수 */
    int nedges;                /* 그래프의 간선 수 */
    int directed;              /* 방향 그래프 여부 (1: 방향, 0: 무방향) */
} graph;

static int discovered[MAXV + 1];
static int processed[MAXV + 1];
static int parent[MAXV + 1];
static int entry_time[MAXV + 1];
static int exit_time[MAXV + 1];
static int dfs_time = 0;

static void process_vertex_early(int v) {
    printf("발견: %c (entry = %d)\n", 'A' + v - 1, entry_time[v]);
}

static void process_vertex_late(int v) {
    printf("종료: %c (exit  = %d)\n", 'A' + v - 1, exit_time[v]);
}

static void process_edge(int v, int y, const graph *g) {
    if (parent[y] == v) {
        printf("  트리 간선:   %c -> %c\n", 'A' + v - 1, 'A' + y - 1);
    } else if (!processed[y] && (g->directed || parent[v] != y)) {
        /* 아직 종료되지 않은 기발견 정점으로 향하면 역방향 간선(사이클; 무방향은 부모 역추적 제외) */
        printf("  역방향 간선: %c -- %c (사이클 검출)\n", 'A' + v - 1, 'A' + y - 1);
    }
}

void dfs(graph *g, int v) {
    edgenode *p; /* 임시 순회 포인터 */
    int y;       /* 이웃 정점 번호 */

    entry_time[v] = ++dfs_time;
    process_vertex_early(v);
    discovered[v] = TRUE;

    p = g->edges[v];
    while (p != NULL) {
        y = p->y;
        if (discovered[y] == FALSE) {
            parent[y] = v;
            process_edge(v, y, g);
            dfs(g, y);
        } else {
            process_edge(v, y, g);
        }
        p = p->next;
    }

    exit_time[v] = ++dfs_time;
    process_vertex_late(v);
    processed[v] = TRUE;
}

static void free_graph(graph *g) {
    for (int i = 1; i <= g->nvertices; i++) {
        edgenode *p = g->edges[i];
        while (p != NULL) {
            edgenode *next = p->next;
            free(p);
            p = next;
        }
        g->edges[i] = NULL;
    }
}

/* 본문 예제처럼 알파벳(정점 번호) 오름차순으로 이웃을 방문하도록 정렬 삽입 */
static void insert_arc_sorted(graph *g, int x, int y, int weight) {
    edgenode *node = (edgenode *)malloc(sizeof(edgenode));
    if (!node) {
        free_graph(g);
        fprintf(stderr, "메모리 할당 실패\n");
        exit(EXIT_FAILURE);
    }
    node->y = y;
    node->weight = weight;

    edgenode **cur = &g->edges[x];
    while (*cur != NULL && (*cur)->y < y) {
        cur = &(*cur)->next;
    }
    node->next = *cur;
    *cur = node;
    g->degree[x]++;
}

static void add_edge(graph *g, int x, int y) {
    insert_arc_sorted(g, x, y, 1);
    if (!g->directed) {
        insert_arc_sorted(g, y, x, 1);
    }
    g->nedges++;
}

int main(void) {
    graph g = { .nvertices = 7, .nedges = 0, .directed = FALSE };

    /* 1=A, 2=B, 3=C, 4=D, 5=E, 6=F, 7=G */
    add_edge(&g, 1, 2); /* AB */
    add_edge(&g, 1, 3); /* AC */
    add_edge(&g, 2, 4); /* BD */
    add_edge(&g, 3, 4); /* CD */
    add_edge(&g, 4, 5); /* DE */
    add_edge(&g, 6, 7); /* FG */

    for (int s = 1; s <= g.nvertices; s++) {
        if (discovered[s] == FALSE) {
            dfs(&g, s);
        }
    }

    printf("\n정점 | 부모 | 발견 | 종료\n");
    for (int v = 1; v <= g.nvertices; v++) {
        char p_ch = parent[v] ? (char)('A' + parent[v] - 1) : '-';
        printf("  %c  |   %c  |  %2d  |  %2d\n",
               'A' + v - 1, p_ch, entry_time[v], exit_time[v]);
    }

    free_graph(&g);
    return 0;
}
```

실행하면 `A(1/10)`, `B(2/9)`, `D(3/8)`, `C(4/5)`, `E(6/7)`가 첫 번째 트리를 이루고(역방향 간선 `C -- A` 검출), 분리된 성분 `F(11/14)`, `G(12/13)`이 두 번째 트리로 출력되어 위 추적 표와 정확히 일치한다.

**복습 문제.** 예제에서 $CD$를 제거하면 첫 번째 트리에서 $C$의 부모는 누구이며, 발견 순서는 어떻게 바뀌는가?

<details>
<summary>풀이 확인</summary>

$A$에서 $B,D,E$까지 들어갔다가 $A$로 돌아온 후에 $C$를 발견한다. $C$의 부모는 $A$이고 첫 번째 트리의 발견 순서는 $A,B,D,E,C$다.

</details>

---

**강의자료 6 p.14–19** · 그래프 탐색 응용, 재귀 DFS와 스택 구현, 인접 리스트와 인접 행렬의 시간 복잡도. 표와 도판은 6.1절 예제의 실행 과정이다.
