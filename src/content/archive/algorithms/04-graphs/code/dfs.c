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

static int pushed;                   /* 스택에 넣은 횟수 */

/* 재귀 대신 스택을 쓴다. 꺼낼 때 방문으로 표시한다. 방문한 순서를 out에 쓴다. */
int dfs_stack(int s, int out[]) {
    static int stack[MAX * MAX];
    bool visited[MAX] = {false};
    int top = 0, count = 0;
    pushed = 1;
    stack[top++] = s;
    while (top > 0) {
        int u = stack[--top];
        if (visited[u]) continue;                /* 먼저 꺼낸 적이 있다 */
        visited[u] = true;
        out[count++] = u;
        for (int v = n - 1; v >= 0; v--)         /* 작은 번호가 먼저 나오게 거꾸로 */
            if (adj[u][v] && !visited[v]) { stack[top++] = v; pushed++; }
    }
    return count;
}

static int color[MAX];               /* 0: 아직 없음, 1과 2: 두 색 */

static bool paint(int u, int c) {
    color[u] = c;
    for (int v = 0; v < n; v++) {
        if (!adj[u][v]) continue;
        if (color[v] == c) return false;         /* 이웃이 같은 색 */
        if (color[v] == 0 && !paint(v, 3 - c)) return false;
    }
    return true;
}

bool is_bipartite(void) {
    for (int v = 0; v < n; v++) color[v] = 0;
    for (int v = 0; v < n; v++)
        if (color[v] == 0 && !paint(v, 1)) return false;
    return true;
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

    int out[MAX], count = dfs_stack(0, out);
    printf("스택으로 방문한 순서:");
    for (int i = 0; i < count; i++) printf(" %c", name[out[i]]);
    printf(" (스택에 %d번 넣음)\n", pushed);
    printf("이분 그래프 %s\n", is_bipartite() ? "맞음" : "아님");
    adj[1][2] = adj[2][1] = 1;
    printf("BC를 더하면 %s\n", is_bipartite() ? "맞음" : "아님");
    return 0;
}
