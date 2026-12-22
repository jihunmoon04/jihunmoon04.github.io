#include <stdbool.h>
#include <stdio.h>

#define N 32
#define W 1024

static int P[N + 1][W + 1];

/* P[i][w]: 처음 i개 물건 중에서 골라 무게 합을 w 이하로 할 때의 최대 가치 */
int knapsack(int n, int cap, const int weight[], const int value[]) {
    for (int w = 0; w <= cap; w++) P[0][w] = 0;
    for (int i = 1; i <= n; i++)
        for (int w = 0; w <= cap; w++) {
            P[i][w] = P[i - 1][w];
            if (weight[i - 1] <= w) {
                int take = P[i - 1][w - weight[i - 1]] + value[i - 1];
                if (take > P[i][w]) P[i][w] = take;
            }
        }
    return P[n][cap];
}

void print_items(int n, int cap, const int weight[]) {
    for (int i = n, w = cap; i > 0; i--)
        if (P[i][w] != P[i - 1][w]) { printf(" %d", i); w -= weight[i - 1]; }
    printf("\n");
}

/* 합을 정확히 target으로 만들 수 있는가 */
bool subset_sum(int n, const int a[], int target) {
    static bool F[W + 1];
    F[0] = true;
    for (int s = 1; s <= target; s++) F[s] = false;
    for (int i = 0; i < n; i++)
        for (int s = target; s >= a[i]; s--)     /* 큰 합부터 */
            if (F[s - a[i]]) F[s] = true;
    return F[target];
}

int main(void) {
    int weight[] = {4, 3, 2, 3}, value[] = {3, 2, 4, 4};
    printf("최대 가치 %d, 고른 물건(뒤에서부터)", knapsack(4, 6, weight, value));
    print_items(4, 6, weight);
    for (int i = 0; i <= 4; i++) {
        for (int w = 0; w <= 6; w++) printf("%3d", P[i][w]);
        printf("\n");
    }
    int a[] = {3, 5, 6};
    for (int t = 7; t <= 9; t++) printf("합 %d: %s\n", t, subset_sum(3, a, t) ? "가능" : "불가능");
    return 0;
}
