#include <limits.h>
#include <stdbool.h>
#include <stdio.h>

#define MAX 64
#define NONE (-1)                    /* 간선 없음. 가중치는 0 이상이어야 한다. */

/* 도달하지 못한 정점의 거리는 INT_MAX다. */
void dijkstra(int n, int w[MAX][MAX], int s, int dist[], int parent[]) {
    bool done[MAX] = {false};
    for (int v = 0; v < n; v++) { dist[v] = INT_MAX; parent[v] = -1; }
    dist[s] = 0;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int v = 0; v < n; v++)              /* 미확정 정점 중 가장 가까운 것 */
            if (!done[v] && dist[v] != INT_MAX && (u == -1 || dist[v] < dist[u])) u = v;
        if (u == -1) break;                      /* 남은 정점에는 갈 수 없다 */
        done[u] = true;
        for (int v = 0; v < n; v++)
            if (!done[v] && w[u][v] != NONE && dist[u] + w[u][v] < dist[v]) {
                dist[v] = dist[u] + w[u][v];
                parent[v] = u;
            }
    }
}

static void print_path(const int parent[], const char *name, int v) {
    if (parent[v] != -1) { print_path(parent, name, parent[v]); printf(" → "); }
    printf("%c", name[v]);
}

int main(void) {
    const char *name = "stxyz";
    int w[MAX][MAX], dist[MAX], parent[MAX];
    for (int i = 0; i < 5; i++) for (int j = 0; j < 5; j++) w[i][j] = NONE;
    int arc[][3] = {{0,1,10},{0,3,5},{1,3,2},{3,1,3},{1,2,1},{3,2,9},{3,4,2},{4,0,7},{2,4,4},{4,2,6}};
    for (int i = 0; i < 10; i++) w[arc[i][0]][arc[i][1]] = arc[i][2];
    dijkstra(5, w, 0, dist, parent);
    for (int v = 0; v < 5; v++) {
        printf("%c: %d  ", name[v], dist[v]);
        print_path(parent, name, v);
        printf("\n");
    }
    return 0;
}
