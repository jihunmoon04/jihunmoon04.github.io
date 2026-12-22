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

/* 마감 순서로 늘어놓은 k번째 작업의 마감이 k 이상이면 모두 지킬 수 있다. */
static int feasible(const Job list[], int count) {
    for (int k = 0; k < count; k++)
        if (list[k].deadline < k + 1) return 0;
    return 1;
}

/* 고른 작업을 마감 순서로 유지하며, 넣어 보고 안 되면 뺀다. */
int schedule_by_list(Job job[], int n) {
    Job list[MAX];
    int count = 0, total = 0;
    qsort(job, (size_t)n, sizeof(Job), by_profit);
    for (int i = 0; i < n; i++) {
        int at = count++;
        while (at > 0 && list[at - 1].deadline > job[i].deadline) { list[at] = list[at - 1]; at--; }
        list[at] = job[i];
        if (feasible(list, count)) { total += job[i].profit; continue; }
        for (count--; at < count; at++) list[at] = list[at + 1];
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
    printf("마감 순서 목록으로 구한 총이익 %d\n", schedule_by_list(job, 9));
    return 0;
}
