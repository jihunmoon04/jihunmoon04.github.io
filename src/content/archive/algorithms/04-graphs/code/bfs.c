#include <stdio.h>

#define MAX 64

/* 인접 행렬에서 s를 시작점으로 탐색한다. 도달하지 못한 정점의 거리는 -1이다. */
void bfs(int n, int adj[MAX][MAX], int s, int dist[], int parent[]) {
    int queue[MAX], head = 0, tail = 0;
    for (int v = 0; v < n; v++) { dist[v] = -1; parent[v] = -1; }
    dist[s] = 0;
    queue[tail++] = s;
    while (head < tail) {
        int u = queue[head++];
        for (int v = 0; v < n; v++)
            if (adj[u][v] && dist[v] == -1) {
                dist[v] = dist[u] + 1;           /* 넣는 순간 발견으로 표시 */
                parent[v] = u;
                queue[tail++] = v;
            }
    }
}

static void print_path(const int parent[], const char *name, int v) {
    if (parent[v] != -1) { print_path(parent, name, parent[v]); printf(" → "); }
    printf("%c", name[v]);
}

int main(void) {
    const char *name = "ABCDEFG";
    int edge[][2] = {{0,1},{0,2},{1,3},{2,3},{3,4},{5,6}};
    int adj[MAX][MAX] = {{0}}, dist[MAX], parent[MAX];
    for (int i = 0; i < 6; i++) adj[edge[i][0]][edge[i][1]] = adj[edge[i][1]][edge[i][0]] = 1;
    bfs(7, adj, 0, dist, parent);
    for (int v = 0; v < 7; v++) printf("%c: %d  ", name[v], dist[v]);
    printf("\nE까지: ");
    print_path(parent, name, 4);
    printf("\n");
    return 0;
}
