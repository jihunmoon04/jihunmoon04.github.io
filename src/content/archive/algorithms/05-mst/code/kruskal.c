#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>

#define MAX 64

typedef struct { int u, v, w; } Edge;

static int parent[MAX], rank_[MAX];

static int find(int x) {
    if (parent[x] != x) parent[x] = find(parent[x]);  /* 경로 압축 */
    return parent[x];
}

/* 서로 다른 집합이었으면 합치고 true를 돌려준다. */
static bool unite(int x, int y) {
    int a = find(x), b = find(y);
    if (a == b) return false;
    if (rank_[a] < rank_[b]) { int t = a; a = b; b = t; }
    parent[b] = a;                 /* 낮은 트리를 높은 트리 아래로 */
    if (rank_[a] == rank_[b]) rank_[a]++;
    return true;
}

static int by_weight(const void *x, const void *y) {
    const Edge *a = x, *b = y;
    return (a->w > b->w) - (a->w < b->w);
}

/* 고른 간선을 out에 쓰고 개수를 돌려준다. 연결 그래프면 n-1개다. */
int kruskal(int n, Edge edge[], int m, Edge out[]) {
    int count = 0;
    for (int v = 0; v < n; v++) { parent[v] = v; rank_[v] = 0; }
    qsort(edge, (size_t)m, sizeof(Edge), by_weight);
    for (int i = 0; i < m && count < n - 1; i++)
        if (unite(edge[i].u, edge[i].v)) out[count++] = edge[i];
    return count;
}

int main(void) {
    Edge edge[] = {{0,1,10},{0,2,6},{0,3,5},{1,3,15},{2,3,4}}, out[MAX];
    int count = kruskal(4, edge, 5, out), total = 0;
    for (int i = 0; i < count; i++) {
        printf("(%d,%d) %d\n", out[i].u, out[i].v, out[i].w);
        total += out[i].w;
    }
    printf("총비용 %d\n", total);
    return 0;
}
