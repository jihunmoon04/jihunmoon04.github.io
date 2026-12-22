#include <stdio.h>
#include <stdlib.h>

#define MAX 32

typedef struct Edge { int to; struct Edge *next; } Edge;

static Edge *list[MAX];              /* 인접 리스트 */
static int matrix[MAX][MAX];         /* 인접 행렬 */

static void add_arc(int u, int v) {
    Edge *e = malloc(sizeof *e);
    if (!e) exit(1);
    e->to = v;
    e->next = list[u];
    list[u] = e;
    matrix[u][v] = 1;
}

static void add_edge(int u, int v) { add_arc(u, v); add_arc(v, u); }

/* 이웃 여부를 확인하면서 읽은 항목 수를 센다. */
static int adjacent_in_list(int u, int v, int *read) {
    *read = 0;
    for (Edge *e = list[u]; e; e = e->next) {
        (*read)++;
        if (e->to == v) return 1;
    }
    return 0;
}

/* 간선이 있는 정점이 모두 이어져 있고 차수가 모두 짝수인가 */
int has_euler_circuit(int n, int m[MAX][MAX]) {
    int seen[MAX] = {0}, stack[MAX], top = 0, start = -1;
    for (int u = 0; u < n; u++) {
        int degree = 0;
        for (int v = 0; v < n; v++) degree += m[u][v];
        if (degree % 2 != 0) return 0;
        if (degree > 0 && start < 0) start = u;
    }
    if (start < 0) return 1;
    seen[start] = 1;
    stack[top++] = start;
    while (top > 0) {
        int u = stack[--top];
        for (int v = 0; v < n; v++)
            if (m[u][v] && !seen[v]) { seen[v] = 1; stack[top++] = v; }
    }
    for (int u = 0; u < n; u++)
        for (int v = 0; v < n; v++) if (m[u][v] && !seen[u]) return 0;
    return 1;
}

int main(void) {
    const char *name = "ABCDEFG";
    int edge[][2] = {{0,1},{0,2},{1,3},{2,3},{3,4},{5,6}};
    for (int i = 0; i < 6; i++) add_edge(edge[i][0], edge[i][1]);

    for (int u = 0; u < 7; u++) {
        int degree = 0;
        printf("%c:", name[u]);
        for (int v = 0; v < 7; v++) printf(" %d", matrix[u][v]);
        printf("  |");
        for (Edge *e = list[u]; e; e = e->next) { printf(" %c", name[e->to]); degree++; }
        printf("  (차수 %d)\n", degree);
    }
    int read, found = adjacent_in_list(3, 5, &read);
    printf("D와 F: %s, 리스트에서 읽은 항목 %d\n", found ? "이웃" : "이웃 아님", read);

    int bow[MAX][MAX] = {{0}}, b[][2] = {{0,1},{1,2},{2,0},{0,3},{3,4},{4,0}};
    for (int i = 0; i < 6; i++) bow[b[i][0]][b[i][1]] = bow[b[i][1]][b[i][0]] = 1;
    printf("한 정점을 함께 쓰는 두 삼각형: 오일러 회로 %s\n", has_euler_circuit(5, bow) ? "있음" : "없음");
    printf("A~G 그래프: 오일러 회로 %s\n", has_euler_circuit(7, matrix) ? "있음" : "없음");
    for (int u = 0; u < 7; u++)
        while (list[u]) { Edge *next = list[u]->next; free(list[u]); list[u] = next; }
    return 0;
}
