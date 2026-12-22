#include <stdio.h>
#include <stdlib.h>

typedef struct { int id; double weight, value; } Item;

static int by_density(const void *x, const void *y) {
    const Item *a = x, *b = y;
    double da = a->value / a->weight, db = b->value / b->weight;
    return (da < db) - (da > db);                /* 큰 것부터 */
}

/* 물건을 쪼갤 수 있을 때의 최대 가치 */
double fractional(Item item[], int n, double cap) {
    double total = 0;
    qsort(item, (size_t)n, sizeof(Item), by_density);
    for (int i = 0; i < n && cap > 0; i++) {
        double take = item[i].weight <= cap ? item[i].weight : cap;
        total += item[i].value * (take / item[i].weight);
        cap -= take;
    }
    return total;
}

static double density(Item x) { return x.value / x.weight; }

static void sift_down(Item h[], int i, int n) {
    for (int c; (c = 2 * i + 1) < n; i = c) {
        if (c + 1 < n && density(h[c + 1]) > density(h[c])) c++;
        if (density(h[i]) >= density(h[c])) return;
        Item t = h[i]; h[i] = h[c]; h[c] = t;
    }
}

/* 정렬하지 않고 최대 힙에서 필요한 만큼만 꺼낸다. 꺼낸 개수를 *used에 쓴다. */
double fractional_heap(Item item[], int n, double cap, int *used) {
    double total = 0;
    *used = 0;
    for (int i = n / 2 - 1; i >= 0; i--) sift_down(item, i, n);
    while (n > 0 && cap > 0) {
        Item top = item[0];
        double take = top.weight <= cap ? top.weight : cap;
        total += top.value * (take / top.weight);
        cap -= take;
        (*used)++;
        item[0] = item[--n];
        sift_down(item, 0, n);
    }
    return total;
}

/* 같은 기준으로 통째로만 담는다. 들어가지 않으면 건너뛴다. */
double whole_only(Item item[], int n, double cap) {
    double total = 0;
    qsort(item, (size_t)n, sizeof(Item), by_density);
    for (int i = 0; i < n; i++)
        if (item[i].weight <= cap) { total += item[i].value; cap -= item[i].weight; }
    return total;
}

int main(void) {
    Item a[] = {{1, 5, 50}, {2, 10, 60}, {3, 20, 140}};
    printf("쪼갤 수 있을 때 %.0f\n", fractional(a, 3, 30));
    printf("통째로만 담을 때 %.0f\n", whole_only(a, 3, 30));
    int used;
    double best = fractional_heap(a, 3, 30, &used);
    printf("힙으로 구하면 %.0f, 꺼낸 물건 %d개\n", best, used);
    return 0;
}
