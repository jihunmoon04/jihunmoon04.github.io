#include <stdio.h>

#define MAX 32

static long calls;

/* 저장하지 않는 재귀 */
double naive(int i, int j, double p) {
    calls++;
    if (i == 0) return 1.0;
    if (j == 0) return 0.0;
    return p * naive(i - 1, j, p) + (1 - p) * naive(i, j - 1, p);
}

/* P[i][j]: 우리 팀이 i승, 상대가 j승을 남겼을 때 우리 팀이 우승할 확률 */
double win_probability(int m, int n, double p) {
    static double P[MAX][MAX];
    for (int j = 1; j <= n; j++) P[0][j] = 1.0;
    for (int i = 1; i <= m; i++) {
        P[i][0] = 0.0;
        for (int j = 1; j <= n; j++)
            P[i][j] = p * P[i - 1][j] + (1 - p) * P[i][j - 1];
    }
    return P[m][n];
}

int main(void) {
    printf("P(2,3) = %.4f, P(4,2) = %.4f\n", win_probability(2, 3, 0.5), win_probability(4, 2, 0.5));
    int size[] = {4, 7, 10};
    for (int k = 0; k < 3; k++) {
        int n = size[k];
        calls = 0;
        naive(n, n, 0.5);
        printf("n = %2d: 재귀 호출 %ld번, 표 %d칸\n", n, calls, n * n);
    }
    return 0;
}
