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
    return 0;
}
