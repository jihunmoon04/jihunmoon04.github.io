#include <stdio.h>
#include <stdlib.h>

#define MAX 64

typedef struct { int id, deadline, profit; } Job;

static int latest[MAX];              /* 루트를 따라가면 t 이하의 가장 늦은 빈 슬롯 */

static int find(int t) {
    if (latest[t] != t) latest[t] = find(latest[t]);
    return latest[t];
}

static int by_profit(const void *x, const void *y) {
    return ((const Job *)y)->profit - ((const Job *)x)->profit;
}

/* slot[1..n]에 작업 번호를 쓰고(빈 슬롯은 0) 총이익을 돌려준다. */
int schedule(Job job[], int n, int slot[]) {
    int total = 0;
    qsort(job, (size_t)n, sizeof(Job), by_profit);
    for (int t = 0; t <= n; t++) { latest[t] = t; slot[t] = 0; }
    for (int i = 0; i < n; i++) {
        int limit = job[i].deadline < n ? job[i].deadline : n;
        int t = find(limit);
        if (t == 0) continue;        /* 마감 안에 빈 슬롯이 없다 */
        slot[t] = job[i].id;
        total += job[i].profit;
        latest[t] = t - 1;           /* 이제 t 대신 t-1 쪽을 본다 */
    }
    return total;
}

int main(void) {
    Job job[] = {{1,1,100},{2,6,80},{3,3,90},{4,3,120},{5,5,40},
                 {6,4,105},{7,1,115},{8,2,85},{9,4,50}};
    int slot[MAX];
    printf("총이익 %d, 슬롯:", schedule(job, 9, slot));
    for (int t = 1; t <= 9; t++) printf(" %d", slot[t]);
    printf("\n");
    return 0;
}
