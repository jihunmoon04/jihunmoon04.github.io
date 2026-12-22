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
    return 0;
}
