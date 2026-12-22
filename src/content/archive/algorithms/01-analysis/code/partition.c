#include <stdio.h>

static long comparisons;
static int depth, max_depth;

static void swap(int *x, int *y) { int t = *x; *x = *y; *y = t; }

/* a[lo..hi]의 마지막 원소를 피벗으로 나누고, 피벗의 최종 위치를 돌려준다. */
int partition(int a[], int lo, int hi) {
    int pivot = a[hi], p = lo;
    for (int i = lo; i < hi; i++) {
        comparisons++;
        if (a[i] < pivot) swap(&a[i], &a[p++]);
    }
    swap(&a[p], &a[hi]);
    return p;
}

/* 첫째, 가운데, 마지막 원소의 중앙값을 마지막 자리로 보낸다. */
static void median_to_end(int a[], int lo, int hi) {
    int mid = lo + (hi - lo) / 2;
    if (a[mid] < a[lo]) swap(&a[mid], &a[lo]);
    if (a[hi] < a[lo]) swap(&a[hi], &a[lo]);
    if (a[mid] < a[hi]) swap(&a[mid], &a[hi]);
}

void quick_sort(int a[], int lo, int hi) {
    if (lo >= hi) return;
    if (++depth > max_depth) max_depth = depth;
    int p = partition(a, lo, hi);
    quick_sort(a, lo, p - 1);
    quick_sort(a, p + 1, hi);
    depth--;
}

/* 작은 쪽만 재귀로 처리하고 큰 쪽은 반복한다. */
void quick_sort_safe(int a[], int lo, int hi) {
    if (++depth > max_depth) max_depth = depth;
    while (lo < hi) {
        median_to_end(a, lo, hi);
        int p = partition(a, lo, hi);
        if (p - lo < hi - p) {
            quick_sort_safe(a, lo, p - 1);
            lo = p + 1;
        } else {
            quick_sort_safe(a, p + 1, hi);
            hi = p - 1;
        }
    }
    depth--;
}

/* k번째로 작은 원소를 찾는다. k는 1부터 센다. */
int quick_select(int a[], int n, int k) {
    int lo = 0, hi = n - 1, target = k - 1;
    while (lo < hi) {
        median_to_end(a, lo, hi);
        int p = partition(a, lo, hi);
        if (p == target) return a[p];
        if (target < p) hi = p - 1;
        else lo = p + 1;
    }
    return a[lo];
}

static void report(const char *name, void (*sort)(int[], int, int), int n) {
    static int a[2000];
    for (int i = 0; i < n; i++) a[i] = i;
    comparisons = 0; depth = 0; max_depth = 0;
    sort(a, 0, n - 1);
    printf("%s 비교 %ld, 재귀 깊이 %d\n", name, comparisons, max_depth);
}

int main(void) {
    int a[] = {6, 3, 8, 2, 5};
    int p = partition(a, 0, 4);
    printf("피벗 위치 %d:", p);
    for (int i = 0; i < 5; i++) printf(" %d", a[i]);
    printf("\n");

    int b[] = {6, 3, 8, 2, 5, 9, 1};
    printf("3번째로 작은 값 %d\n", quick_select(b, 7, 3));

    printf("정렬된 입력 1000개\n");
    report("  마지막 원소 피벗:", quick_sort, 1000);
    report("  세 값의 중앙값:  ", quick_sort_safe, 1000);
    return 0;
}
