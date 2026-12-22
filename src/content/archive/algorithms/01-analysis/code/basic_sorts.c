#include <stdio.h>
#include <string.h>

typedef struct { int key; char tag; } Item;

static long comparisons, moves;      /* 키 비교 횟수, 원소를 옮긴 횟수 */

static int less(Item x, Item y) { comparisons++; return x.key < y.key; }
static void swap(Item *x, Item *y) { Item t = *x; *x = *y; *y = t; moves += 3; }

/* a[0..i-1]은 정렬되어 있다. a[i]를 알맞은 자리에 끼워 넣는다. */
void insertion_sort(Item a[], int n) {
    for (int i = 1; i < n; i++) {
        Item x = a[i];
        int j = i;
        while (j > 0 && less(x, a[j - 1])) { a[j] = a[j - 1]; moves++; j--; }
        a[j] = x;
        moves += 2;
    }
}

/* a[i..n-1]의 최솟값을 찾아 a[i]와 맞바꾼다. */
void selection_sort(Item a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int min = i;
        for (int j = i + 1; j < n; j++)
            if (less(a[j], a[min])) min = j;
        if (min != i) swap(&a[i], &a[min]);
    }
}

/* 뒤에서부터 이웃한 둘을 비교해, 작은 원소를 앞으로 보낸다. */
void bubble_sort(Item a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int swapped = 0;
        for (int j = n - 1; j > i; j--)
            if (less(a[j], a[j - 1])) { swap(&a[j], &a[j - 1]); swapped = 1; }
        if (!swapped) break;         /* 바뀐 것이 없으면 이미 정렬됨 */
    }
}

static void show(const char *name, void (*sort)(Item[], int)) {
    Item a[] = {{2,'a'},{2,'b'},{1,'c'}};
    sort(a, 3);
    printf("%s:", name);
    for (int i = 0; i < 3; i++) printf(" %d%c", a[i].key, a[i].tag);
    printf("\n");
}

static void count(const char *name, void (*sort)(Item[], int), int kind) {
    static Item a[1000];
    unsigned seed = 1;
    for (int i = 0; i < 1000; i++) {
        seed = seed * 1103515245u + 12345u;
        a[i].key = kind == 0 ? i : kind == 1 ? 1000 - i : (int)(seed >> 8);
    }
    comparisons = moves = 0;
    sort(a, 1000);
    printf("  %s 비교 %ld, 이동 %ld\n", name, comparisons, moves);
}

int main(void) {
    void (*sort[])(Item[], int) = {insertion_sort, selection_sort, bubble_sort};
    const char *name[] = {"삽입", "선택", "버블"}, *input[] = {"정렬됨", "역순", "무작위"};
    for (int s = 0; s < 3; s++) show(name[s], sort[s]);
    for (int k = 0; k < 3; k++) {
        printf("%s 1000개\n", input[k]);
        for (int s = 0; s < 3; s++) count(name[s], sort[s], k);
    }
    return 0;
}
