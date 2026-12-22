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

int main(void) {
    Item a[] = {{5,'a'},{2,'b'},{8,'c'},{2,'d'},{9,'e'},{1,'f'},{5,'g'},{3,'h'}};
    int n = (int)(sizeof a / sizeof a[0]);
    merge_sort(a, 0, n);
    for (int i = 0; i < n; i++) printf("%d%c ", a[i].key, a[i].tag);
    printf("\n옮긴 원소 수: %ld\n", merged);
    return 0;
}
