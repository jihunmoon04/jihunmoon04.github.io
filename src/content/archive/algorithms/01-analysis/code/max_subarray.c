#include <limits.h>
#include <stdio.h>

#define MAX 64

static long steps;                   /* 원소를 더하거나 비교하려고 읽은 횟수 */

/* 1. 모든 구간을 처음부터 다시 더한다. */
int by_all_sums(const int a[], int n) {
    int best = INT_MIN;
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            int sum = 0;
            for (int k = i; k <= j; k++) { sum += a[k]; steps++; }
            if (sum > best) best = sum;
        }
    return best;
}

/* 2. 시작점을 정하고, 끝점을 옮기며 직전 합에 하나만 더한다. */
int by_running_sum(const int a[], int n) {
    int best = INT_MIN;
    for (int i = 0; i < n; i++) {
        int sum = 0;
        for (int j = i; j < n; j++) {
            sum += a[j]; steps++;
            if (sum > best) best = sum;
        }
    }
    return best;
}

/* 3. a[lo..hi]를 반으로 나누고, 가운데를 지나는 구간을 따로 구한다. */
int by_halves(const int a[], int lo, int hi) {
    if (lo == hi) { steps++; return a[lo]; }
    int mid = lo + (hi - lo) / 2;
    int best = by_halves(a, lo, mid);
    int right = by_halves(a, mid + 1, hi);
    if (right > best) best = right;

    int left_max = INT_MIN, right_max = INT_MIN;
    for (int i = mid, sum = 0; i >= lo; i--) {
        sum += a[i]; steps++;
        if (sum > left_max) left_max = sum;
    }
    for (int j = mid + 1, sum = 0; j <= hi; j++) {
        sum += a[j]; steps++;
        if (sum > right_max) right_max = sum;
    }
    if (left_max + right_max > best) best = left_max + right_max;
    return best;
}

/* 4. 현재 원소에서 끝나는 최대 합만 이어 간다. */
int by_ending(const int a[], int n, int *first, int *last) {
    int ending = a[0], best = a[0], start = 0;
    steps++;
    *first = *last = 0;
    for (int i = 1; i < n; i++) {
        steps++;
        if (ending > 0) ending += a[i];
        else { ending = a[i]; start = i; }
        if (ending > best) { best = ending; *first = start; *last = i; }
    }
    return best;
}

typedef struct { int sum, top, bottom, left, right; } Area;

/* 2차원: 왼쪽 열과 오른쪽 열을 정하고, 행마다 더한 값에 4번을 쓴다. */
Area max_rectangle(int rows, int cols, int a[MAX][MAX]) {
    Area best = {INT_MIN, 0, 0, 0, 0};
    for (int left = 0; left < cols; left++) {
        int row_sum[MAX] = {0};
        for (int right = left; right < cols; right++) {
            int first, last;
            for (int r = 0; r < rows; r++) row_sum[r] += a[r][right];
            int sum = by_ending(row_sum, rows, &first, &last);
            if (sum > best.sum) best = (Area){sum, first, last, left, right};
        }
    }
    return best;
}

static int S[MAX + 1][MAX + 1];      /* S[i][j]: 위 i개 행, 왼쪽 j개 열의 합 */

void build_table(int rows, int cols, int a[MAX][MAX]) {
    for (int i = 1; i <= rows; i++)
        for (int j = 1; j <= cols; j++)
            S[i][j] = a[i - 1][j - 1] + S[i - 1][j] + S[i][j - 1] - S[i - 1][j - 1];
}

/* top..bottom 행, left..right 열의 합. 네 값만 읽는다. */
int area_sum(int top, int bottom, int left, int right) {
    return S[bottom + 1][right + 1] - S[top][right + 1]
         - S[bottom + 1][left] + S[top][left];
}

int main(void) {
    int a[] = {3, -5, 4, 2, -1, 6, -8, 5}, first, last;
    printf("%d %d %d ", by_all_sums(a, 8), by_running_sum(a, 8), by_halves(a, 0, 7));
    printf("%d", by_ending(a, 8, &first, &last));
    printf(", 구간 [%d, %d]\n", first, last);

    static int big[1000];
    for (int i = 0; i < 1000; i++) big[i] = i * 7919 % 201 - 100;
    for (int n = 10; n <= 1000; n *= 10) {
        long c[4];
        steps = 0; by_all_sums(big, n); c[0] = steps;
        steps = 0; by_running_sum(big, n); c[1] = steps;
        steps = 0; by_halves(big, 0, n - 1); c[2] = steps;
        steps = 0; by_ending(big, n, &first, &last); c[3] = steps;
        printf("n = %4d: %ld, %ld, %ld, %ld\n", n, c[0], c[1], c[2], c[3]);
    }

    int m[MAX][MAX] = {{1, -2, 3, -1}, {-4, 5, 2, -3}, {2, 1, 4, -6}};
    Area r = max_rectangle(3, 4, m);
    build_table(3, 4, m);
    printf("최대 직사각형 %d: %d~%d행, %d~%d열 (합 확인 %d)\n", r.sum, r.top, r.bottom, r.left, r.right,
           area_sum(r.top, r.bottom, r.left, r.right));
    return 0;
}
