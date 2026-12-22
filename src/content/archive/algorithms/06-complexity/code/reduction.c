#include <stdbool.h>
#include <stdio.h>

#define W 4096

/* 배낭 판정 문제: 무게 합 ≤ cap이면서 가치 합 ≥ goal인 선택이 있는가 */
bool knapsack_decision(int n, const int weight[], const int value[], int cap, int goal) {
    static int best[W + 1];
    for (int w = 0; w <= cap; w++) best[w] = 0;
    for (int i = 0; i < n; i++)
        for (int w = cap; w >= weight[i]; w--)
            if (best[w - weight[i]] + value[i] > best[w]) best[w] = best[w - weight[i]] + value[i];
    return best[cap] >= goal;
}

/* 부분합 ≤p 배낭: 무게와 가치에 같은 수를 넣는다. */
bool subset_sum(int n, const int a[], int target) {
    return knapsack_decision(n, a, a, target, target);
}

/* 분할 ≤p 부분합: 전체 합의 절반을 목표로 한다. */
bool partition(int n, const int a[]) {
    int total = 0;
    for (int i = 0; i < n; i++) total += a[i];
    if (total % 2 != 0) return false;
    return subset_sum(n, a, total / 2);
}

int main(void) {
    int yes[] = {3, 1, 4, 2, 2}, no[] = {5, 1, 2};
    printf("{3,1,4,2,2}: %s\n", partition(5, yes) ? "Yes" : "No");
    printf("{5,1,2}: %s\n", partition(3, no) ? "Yes" : "No");
    return 0;
}
