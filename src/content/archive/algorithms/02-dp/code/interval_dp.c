#include <float.h>
#include <limits.h>
#include <math.h>
#include <stdio.h>

#define MAX 32

static long M[MAX][MAX];
static int split[MAX][MAX];

/* 행렬 A_i의 크기는 d[i-1] × d[i]. 1 ≤ i ≤ n */
long matrix_chain(int n, const int d[]) {
    for (int i = 1; i <= n; i++) M[i][i] = 0;
    for (int len = 2; len <= n; len++) {
        for (int i = 1; i + len - 1 <= n; i++) {
            int j = i + len - 1;
            M[i][j] = LONG_MAX;
            for (int k = i; k < j; k++) {
                long cost = M[i][k] + M[k + 1][j] + (long)d[i - 1] * d[k] * d[j];
                if (cost < M[i][j]) { M[i][j] = cost; split[i][j] = k; }
            }
        }
    }
    return M[1][n];
}

void print_order(int i, int j) {
    if (i == j) { printf("A%d", i); return; }
    printf("(");
    print_order(i, split[i][j]);
    print_order(split[i][j] + 1, j);
    printf(")");
}

/* 이웃한 꼭짓점을 잇는 선은 다각형의 변이므로 비용이 0이다. */
static double chord(double p[][2], int a, int b) {
    return b - a == 1 ? 0 : hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]);
}

/* C[i][s]: 꼭짓점 i부터 연속한 s개로 된 부분 다각형을 나누는 최소 비용 */
double triangulation(int n, double p[][2]) {
    static double C[MAX][MAX + 1];
    for (int i = 0; i < n; i++) C[i][2] = C[i][3] = 0;
    for (int s = 4; s <= n; s++) {
        for (int i = 0; i + s <= n; i++) {
            C[i][s] = DBL_MAX;
            for (int k = 1; k <= s - 2; k++) {
                double cost = C[i][k + 1] + C[i + k][s - k]
                            + chord(p, i, i + k) + chord(p, i + k, i + s - 1);
                if (cost < C[i][s]) C[i][s] = cost;
            }
        }
    }
    return C[0][n];
}

int main(void) {
    int d[] = {20, 2, 30, 12, 8};
    printf("최소 곱셈 횟수 %ld, 순서 ", matrix_chain(4, d));
    print_order(1, 4);
    printf("\n");
    for (int i = 1; i <= 4; i++) {
        for (int j = 1; j <= 4; j++) {
            if (j < i) printf("%8s", "");
            else printf("%8ld", M[i][j]);
        }
        printf("\n");
    }
    double pentagon[][2] = {{0, 0}, {0, 3}, {3, 4}, {5, 2}, {4, 0}};
    printf("최소 삼각분할 %.2f\n", triangulation(5, pentagon));
    return 0;
}
