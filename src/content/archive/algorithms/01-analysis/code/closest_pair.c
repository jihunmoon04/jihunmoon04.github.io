#include <float.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#define MAX 4096

typedef struct { double x, y; int rank; } Point;       /* rank: x 순서에서의 자리 */

static long checked;                 /* 거리를 계산한 쌍의 수 */

static double distance(Point p, Point q) { checked++; return hypot(p.x - q.x, p.y - q.y); }

static int by_x(const void *a, const void *b) {
    const Point *p = a, *q = b;
    return (p->x > q->x) - (p->x < q->x);
}
static int by_y(const void *a, const void *b) {
    const Point *p = a, *q = b;
    return (p->y > q->y) - (p->y < q->y);
}

/* px[0..n)는 x 순서, py[0..n)는 같은 점을 y 순서로 늘어놓은 것 */
static double solve(const Point px[], const Point py[], int n) {
    double d = DBL_MAX;
    if (n <= 3) {
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++) d = fmin(d, distance(px[i], px[j]));
        return d;
    }
    int mid = n / 2, nl = 0, nr = 0, ns = 0;
    double line = px[mid].x;
    Point *y = malloc((size_t)n * sizeof(Point)), *strip = malloc((size_t)n * sizeof(Point));
    if (!y || !strip) exit(1);
    for (int i = 0; i < n; i++)      /* y 순서를 지키며 양쪽으로 나눈다 */
        if (py[i].rank < px[mid].rank) y[nl++] = py[i];
        else y[mid + nr++] = py[i];
    d = fmin(solve(px, y, mid), solve(px + mid, y + mid, n - mid));

    for (int i = 0; i < n; i++)      /* 경계에서 d보다 가까운 점만 남긴다 */
        if (fabs(py[i].x - line) < d) strip[ns++] = py[i];
    for (int i = 0; i < ns; i++)
        for (int j = i + 1; j < ns && j <= i + 7; j++)
            d = fmin(d, distance(strip[i], strip[j]));
    free(y);
    free(strip);
    return d;
}

double closest_pair(const Point p[], int n) {
    static Point px[MAX], py[MAX];
    for (int i = 0; i < n; i++) px[i] = p[i];
    qsort(px, (size_t)n, sizeof(Point), by_x);
    for (int i = 0; i < n; i++) { px[i].rank = i; py[i] = px[i]; }
    qsort(py, (size_t)n, sizeof(Point), by_y);
    return solve(px, py, n);
}

int main(void) {
    Point p[] = {{1,2,0},{2,7,0},{4,4,0},{5,9,0},{6.5,5,0},{7.5,6,0},{9,1,0},{10,8,0},{12,3,0},{13,7,0}};
    printf("가장 가까운 거리 %.3f\n", closest_pair(p, 10));

    static Point q[MAX];
    unsigned seed = 1;
    for (int n = 256; n <= 4096; n *= 4) {
        for (int i = 0; i < n; i++) {
            seed = seed * 1103515245u + 12345u; q[i].x = (seed >> 8) % 1000003;
            seed = seed * 1103515245u + 12345u; q[i].y = (seed >> 8) % 1000003;
        }
        checked = 0;
        closest_pair(q, n);
        printf("n = %4d: 모든 쌍 %ld, 분할 정복 %ld\n", n, (long)n * (n - 1) / 2, checked);
    }
    return 0;
}
