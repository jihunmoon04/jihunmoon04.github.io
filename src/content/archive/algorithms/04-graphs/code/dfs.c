#include <stdbool.h>
#include <stdio.h>

#define MAX 64

static int n, adj[MAX][MAX];
static int discovered[MAX], finished[MAX], parent[MAX], now;
static bool has_cycle;

static void visit(int u) {
    discovered[u] = ++now;
    for (int v = 0; v < n; v++) {
        if (!adj[u][v]) continue;
        if (discovered[v] == 0) {
            parent[v] = u;
            visit(v);
        } else if (v != parent[u]) {
            has_cycle = true;                    /* 부모가 아닌, 이미 발견한 이웃 */
        }
    }
    finished[u] = ++now;
}

/* 연결 요소의 수를 돌려준다. */
int dfs(void) {
    int components = 0;
    now = 0;
    has_cycle = false;
    for (int v = 0; v < n; v++) { discovered[v] = finished[v] = 0; parent[v] = -1; }
    for (int v = 0; v < n; v++)
        if (discovered[v] == 0) { components++; visit(v); }
    return components;
}

int main(void) {
    const char *name = "ABCDEFG";
    int edge[][2] = {{0,1},{0,2},{1,3},{2,3},{3,4},{5,6}};
    n = 7;
    for (int i = 0; i < 6; i++) adj[edge[i][0]][edge[i][1]] = adj[edge[i][1]][edge[i][0]] = 1;
    int components = dfs();
    for (int v = 0; v < n; v++)
        printf("%c: %2d / %2d, 부모 %c\n", name[v], discovered[v], finished[v],
               parent[v] < 0 ? '-' : name[parent[v]]);
    printf("연결 요소 %d개, 사이클 %s\n", components, has_cycle ? "있음" : "없음");
    return 0;
}
