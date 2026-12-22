#include <stdio.h>

#define MAX 16

static int S[MAX][MAX];
static char from[MAX][MAX];          /* 'U': 위에서, 'L': 왼쪽에서 */

/* right[i][j]: (i,j) → (i,j+1),  down[i][j]: (i,j) → (i+1,j) */
int grid_max(int n, int m, int right[MAX][MAX], int down[MAX][MAX]) {
    S[0][0] = 0;
    for (int j = 1; j <= m; j++) { S[0][j] = S[0][j - 1] + right[0][j - 1]; from[0][j] = 'L'; }
    for (int i = 1; i <= n; i++) {
        S[i][0] = S[i - 1][0] + down[i - 1][0];
        from[i][0] = 'U';
        for (int j = 1; j <= m; j++) {
            int up = S[i - 1][j] + down[i - 1][j];
            int left = S[i][j - 1] + right[i][j - 1];
            S[i][j] = up >= left ? up : left;
            from[i][j] = up >= left ? 'U' : 'L';
        }
    }
    return S[n][m];
}

void print_path(int i, int j) {
    if (i > 0 || j > 0) {
        if (from[i][j] == 'U') print_path(i - 1, j);
        else print_path(i, j - 1);
        printf(" → ");
    }
    printf("(%d,%d)", i, j);
}

/* 체커보드: 첫 행 아무 곳에서 시작해 아래 세 방향으로 내려간다. */
int checkerboard(int n, int cost[MAX][MAX]) {
    int prev[MAX], cur[MAX];
    for (int j = 0; j < n; j++) prev[j] = cost[0][j];
    for (int i = 1; i < n; i++) {
        for (int j = 0; j < n; j++) {
            int best = prev[j];
            if (j > 0 && prev[j - 1] < best) best = prev[j - 1];
            if (j < n - 1 && prev[j + 1] < best) best = prev[j + 1];
            cur[j] = best + cost[i][j];
        }
        for (int j = 0; j < n; j++) prev[j] = cur[j];
    }
    int best = prev[0];
    for (int j = 1; j < n; j++) if (prev[j] < best) best = prev[j];
    return best;
}

int main(void) {
    int right[MAX][MAX] = {{5, 9}, {2, 3}, {1, 8}};
    int down[MAX][MAX] = {{3, 2, 1}, {4, 6, 1}};
    printf("최대 점수 %d\n", grid_max(2, 2, right, down));
    for (int i = 0; i <= 2; i++) {
        for (int j = 0; j <= 2; j++) printf("%4d", S[i][j]);
        printf("\n");
    }
    print_path(2, 2);
    printf("\n");

    int cost[MAX][MAX] = {{7,3,5,6,1},{2,6,7,0,2},{3,5,7,8,2},{7,6,1,1,4},{6,7,4,7,8}};
    printf("체커보드 최소 비용 %d\n", checkerboard(5, cost));
    return 0;
}
