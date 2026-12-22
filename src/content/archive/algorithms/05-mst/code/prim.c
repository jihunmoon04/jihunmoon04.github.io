#include <limits.h>
#include <stdbool.h>
#include <stdio.h>

#define MAX 64
#define NONE INT_MAX                 /* 간선 없음 */

/* MST의 총비용을 돌려준다. 그래프가 연결되어 있지 않으면 -1. */
int prim(int n, int w[MAX][MAX], int start, int parent[]) {
    bool in_tree[MAX] = {false};
    int cost[MAX], total = 0;
    for (int v = 0; v < n; v++) { cost[v] = NONE; parent[v] = -1; }
    cost[start] = 0;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int v = 0; v < n; v++)
            if (!in_tree[v] && cost[v] != NONE && (u == -1 || cost[v] < cost[u])) u = v;
        if (u == -1) return -1;
        in_tree[u] = true;
        total += cost[u];
        for (int v = 0; v < n; v++)
            if (!in_tree[v] && w[u][v] < cost[v]) {
                cost[v] = w[u][v];               /* 간선 하나의 비용 */
                parent[v] = u;                   /* 그 간선의 트리 쪽 끝 */
            }
    }
    return total;
}

int main(void) {
    int w[MAX][MAX], parent[MAX];
    for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) w[i][j] = NONE;
    int edge[][3] = {{0,1,10},{0,2,6},{0,3,5},{1,3,15},{2,3,4}};
    for (int i = 0; i < 5; i++) w[edge[i][0]][edge[i][1]] = w[edge[i][1]][edge[i][0]] = edge[i][2];
    printf("총비용 %d\n", prim(4, w, 1, parent));
    for (int v = 0; v < 4; v++)
        if (parent[v] != -1) printf("(%d,%d) %d\n", parent[v], v, w[parent[v]][v]);
    return 0;
}
