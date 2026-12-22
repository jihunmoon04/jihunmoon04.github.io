#include <stdio.h>

#define MAX 64
#define INF 1000000000               /* 경로 없음 */

static int D[MAX][MAX], next[MAX][MAX];

/* D에 간선 가중치를 채운 뒤 부른다. 음수 사이클이 없어야 한다. */
void floyd_warshall(int n) {
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++) next[i][j] = D[i][j] < INF ? j : -1;
    for (int k = 0; k < n; k++)
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (D[i][k] < INF && D[k][j] < INF && D[i][k] + D[k][j] < D[i][j]) {
                    D[i][j] = D[i][k] + D[k][j];
                    next[i][j] = next[i][k];     /* k로 가는 첫걸음을 따른다 */
                }
}

void print_path(int from, int to) {
    if (next[from][to] == -1) { printf("경로 없음\n"); return; }
    printf("%d", from);
    while (from != to) {
        from = next[from][to];                   /* 목적지는 그대로 둔다 */
        printf(" → %d", from);
    }
    printf("\n");
}

int main(void) {
    int n = 4;
    for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) D[i][j] = i == j ? 0 : INF;
    D[0][1] = 4; D[0][2] = 10; D[0][3] = 15;
    D[1][2] = -2; D[2][3] = 3; D[3][1] = 4;
    floyd_warshall(n);
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            if (D[i][j] == INF) printf("   ∞");
            else printf("%4d", D[i][j]);
        }
        printf("\n");
    }
    print_path(0, 3);
    return 0;
}
