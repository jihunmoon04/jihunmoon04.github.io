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
    return 0;
}
