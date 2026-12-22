#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define MAX 1024

typedef struct { int key; char tag; } Item;

static Item buffer[MAX];
static long merged;                  /* 병합할 때 옮긴 원소 수 */

/* a[lo..mid)와 a[mid..hi)는 각각 정렬되어 있다. */
static void merge(Item a[], int lo, int mid, int hi) {
    int i = lo, j = mid;
    for (int k = lo; k < hi; k++) {
        if (j >= hi || (i < mid && a[i].key <= a[j].key)) buffer[k] = a[i++];
        else buffer[k] = a[j++];
        merged++;
    }
    memcpy(a + lo, buffer + lo, (size_t)(hi - lo) * sizeof(Item));
}

void merge_sort(Item a[], int lo, int hi) {
    if (hi - lo <= 1) return;        /* 원소가 하나 이하면 이미 정렬됨 */
    int mid = lo + (hi - lo) / 2;
    merge_sort(a, lo, mid);
    merge_sort(a, mid, hi);
    merge(a, lo, mid, hi);
}

static int compared;

/* 최댓값과 최솟값을 함께 찾는다. a[lo..hi), 원소는 하나 이상 */
void max_min(const int a[], int lo, int hi, int *max, int *min) {
    if (hi - lo == 1) { *max = *min = a[lo]; return; }
    if (hi - lo == 2) {
        compared++;                  /* 한 번 비교하면 둘 다 정해진다 */
        int first = a[lo] > a[lo + 1];
        *max = a[first ? lo : lo + 1];
        *min = a[first ? lo + 1 : lo];
        return;
    }
    int mid = lo + (hi - lo) / 2, max2, min2;
    max_min(a, lo, mid, max, min);
    max_min(a, mid, hi, &max2, &min2);
    compared += 2;
    if (max2 > *max) *max = max2;
    if (min2 < *min) *min = min2;
}

static int multiplied;

/* n비트 수 두 개를 절반 크기의 곱셈 세 번으로 곱한다. */
uint64_t multiply(uint64_t x, uint64_t y, int n) {
    if (n <= 4) { multiplied++; return x * y; }
    int h = n / 2;
    uint64_t low = ((uint64_t)1 << h) - 1;
    uint64_t a = x >> h, b = x & low, c = y >> h, d = y & low;
    uint64_t v = multiply(a, c, n - h), w = multiply(b, d, h);
    uint64_t u = multiply(a + b, c + d, n - h + 1);
    return (v << (2 * h)) + ((u - v - w) << h) + w;
}

int main(void) {
    Item a[] = {{5,'a'},{2,'b'},{8,'c'},{2,'d'},{9,'e'},{1,'f'},{5,'g'},{3,'h'}};
    int n = (int)(sizeof a / sizeof a[0]);
    merge_sort(a, 0, n);
    for (int i = 0; i < n; i++) printf("%d%c ", a[i].key, a[i].tag);
    printf("\n옮긴 원소 수: %ld\n", merged);

    int b[] = {3, 9, 1, 7, 4, 8, 2, 6}, max, min;
    max_min(b, 0, 8, &max, &min);
    printf("최댓값 %d, 최솟값 %d, 비교 %d번\n", max, min, compared);

    uint64_t p = multiply(4000000000u, 3000000001u, 32);
    printf("%llu, 작은 곱셈 %d번\n", (unsigned long long)p, multiplied);
    return 0;
}
