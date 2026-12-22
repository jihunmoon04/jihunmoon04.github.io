#include <stdio.h>
#include <stdlib.h>

typedef struct { int id, start, end; } Interval;
typedef struct { int id, time, deadline; } Job;

static int by_end(const void *x, const void *y) {
    return ((const Interval *)x)->end - ((const Interval *)y)->end;
}
static int by_time(const void *x, const void *y) {
    return ((const Job *)x)->time - ((const Job *)y)->time;
}
static int by_deadline(const void *x, const void *y) {
    return ((const Job *)x)->deadline - ((const Job *)y)->deadline;
}

/* 겹치지 않게 고를 수 있는 구간의 최대 개수. 고른 번호를 out에 쓴다. */
int select_intervals(Interval a[], int n, int out[]) {
    int count = 0, last_end = 0;
    qsort(a, (size_t)n, sizeof(Interval), by_end);
    for (int i = 0; i < n; i++)
        if (count == 0 || a[i].start >= last_end) {
            out[count++] = a[i].id;
            last_end = a[i].end;
        }
    return count;
}

/* 완료 시각 합의 최솟값 */
int min_total_time(Job a[], int n) {
    int now = 0, total = 0;
    qsort(a, (size_t)n, sizeof(Job), by_time);
    for (int i = 0; i < n; i++) { now += a[i].time; total += now; }
    return total;
}

/* 최대 지연의 최솟값 (모두 마감을 지키면 0) */
int min_max_lateness(Job a[], int n) {
    int now = 0, worst = 0;
    qsort(a, (size_t)n, sizeof(Job), by_deadline);
    for (int i = 0; i < n; i++) {
        now += a[i].time;
        if (now - a[i].deadline > worst) worst = now - a[i].deadline;
    }
    return worst;
}

int main(void) {
    Interval iv[] = {{1,1,4},{2,3,5},{3,0,6},{4,5,7},{5,3,8},{6,5,9},
                     {7,6,10},{8,8,11},{9,8,12},{10,2,13},{11,11,14}};
    int out[16], n = select_intervals(iv, 11, out);
    printf("구간 %d개:", n);
    for (int i = 0; i < n; i++) printf(" a%d", out[i]);
    printf("\n");

    Job wait[] = {{1,5,0},{2,10,0},{3,4,0}};
    printf("완료 시각의 합 %d\n", min_total_time(wait, 3));

    Job late[] = {{1,3,6},{2,2,8},{3,1,9},{4,4,9},{5,3,14},{6,2,15}};
    printf("최대 지연 %d\n", min_max_lateness(late, 6));
    return 0;
}
