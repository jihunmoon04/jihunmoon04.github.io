#include <stdio.h>

#define MAX 64

/* 원소를 하나 이상 고르는 최대 부분합 */
int max_subarray(const int a[], int n, int *first, int *last) {
    int ending = a[0], best = a[0], start = 0;
    *first = *last = 0;
    for (int i = 1; i < n; i++) {
        if (ending > 0) ending += a[i];
        else { ending = a[i]; start = i; }
        if (ending > best) { best = ending; *first = start; *last = i; }
    }
    return best;
}

/* 최장 증가 부분 수열. 고른 원소의 인덱스를 out에 쓰고 길이를 돌려준다. */
int lis(const int a[], int n, int out[]) {
    int length[MAX], prev[MAX], best = 0;
    for (int i = 0; i < n; i++) {
        length[i] = 1;
        prev[i] = -1;
        for (int k = 0; k < i; k++)
            if (a[k] < a[i] && length[k] + 1 > length[i]) {
                length[i] = length[k] + 1;
                prev[i] = k;
            }
        if (length[i] > length[best]) best = i;
    }
    int len = length[best];
    for (int i = best, k = len - 1; i != -1; i = prev[i]) out[k--] = i;
    return len;
}

int main(void) {
    int a[] = {4, -1, 2, -7, 3, 5, -2};
    int first, last;
    int sum = max_subarray(a, 7, &first, &last);
    printf("최대 부분합 %d, 구간 [%d, %d]\n", sum, first, last);

    int b[] = {10, 22, 9, 33, 21, 50, 41, 60, 80}, out[MAX];
    int len = lis(b, 9, out);
    printf("LIS 길이 %d:", len);
    for (int i = 0; i < len; i++) printf(" %d", b[out[i]]);
    printf("\n");
    return 0;
}
