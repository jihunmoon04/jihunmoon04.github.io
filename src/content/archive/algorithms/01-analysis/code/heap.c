#include <stdio.h>

#define MAX 5000

/* 최소 힙. key[1..size]를 쓰고 key[0]은 비워 둔다. */
typedef struct { int size; int key[MAX + 1]; } Heap;

static long swaps;

static void swap(int *x, int *y) { int t = *x; *x = *y; *y = t; swaps++; }

static void sift_up(Heap *h, int i) {
    while (i > 1 && h->key[i] < h->key[i / 2]) {
        swap(&h->key[i], &h->key[i / 2]);
        i /= 2;
    }
}

static void sift_down(Heap *h, int i) {
    while (2 * i <= h->size) {
        int child = 2 * i;
        if (child < h->size && h->key[child + 1] < h->key[child]) child++;
        if (h->key[i] <= h->key[child]) break;
        swap(&h->key[i], &h->key[child]);
        i = child;
    }
}

void heap_push(Heap *h, int key) {
    h->key[++h->size] = key;
    sift_up(h, h->size);
}

int heap_pop(Heap *h) {
    int top = h->key[1];
    h->key[1] = h->key[h->size--];
    sift_down(h, 1);
    return top;
}

/* key[1..size]에 이미 들어 있는 값을 힙으로 바꾼다. */
void heap_build(Heap *h) {
    for (int i = h->size / 2; i >= 1; i--) sift_down(h, i);
}

/* 힙 정렬에는 최대 힙을 쓴다. a[1..n]을 오름차순으로 정렬한다. */
static void sift_down_max(int a[], int i, int size) {
    while (2 * i <= size) {
        int child = 2 * i;
        if (child < size && a[child + 1] > a[child]) child++;
        if (a[i] >= a[child]) break;
        swap(&a[i], &a[child]);
        i = child;
    }
}

void heap_sort(int a[], int n) {
    for (int i = n / 2; i >= 1; i--) sift_down_max(a, i, n);  /* 최대 힙 만들기 */
    for (int size = n; size > 1; size--) {
        swap(&a[1], &a[size]);               /* 최댓값을 맨 뒤로 */
        sift_down_max(a, 1, size - 1);
    }
}

int main(void) {
    static Heap h;
    int data[] = {7, 6, 5, 4, 3, 2, 1};
    h.size = 7;
    for (int i = 0; i < 7; i++) h.key[i + 1] = data[i];
    for (int i = h.size / 2; i >= 1; i--) {
        sift_down(&h, i);
        printf("i = %d:", i);
        for (int k = 1; k <= h.size; k++) printf(" %d", h.key[k]);
        printf("\n");
    }
    printf("꺼낸 순서:");
    while (h.size > 0) printf(" %d", heap_pop(&h));
    printf("\n");

    int n = 1023;
    static Heap a, b;
    swaps = 0;
    for (int i = n; i >= 1; i--) heap_push(&a, i);
    printf("하나씩 삽입: 교환 %ld번\n", swaps);
    swaps = 0;
    b.size = n;
    for (int i = 1; i <= n; i++) b.key[i] = n + 1 - i;
    heap_build(&b);
    printf("한꺼번에 구축: 교환 %ld번\n", swaps);

    int s[] = {0, 4, 10, 3, 5, 1};
    for (int i = 5 / 2; i >= 1; i--) sift_down_max(s, i, 5);
    for (int size = 5; size >= 1; size--) {
        for (int k = 1; k <= 5; k++) printf("%s%d", k == size + 1 ? " | " : " ", s[k]);
        printf("\n");
        if (size > 1) { swap(&s[1], &s[size]); sift_down_max(s, 1, size - 1); }
    }
    return 0;
}
