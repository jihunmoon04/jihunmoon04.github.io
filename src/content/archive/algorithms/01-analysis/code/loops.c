#include <stdio.h>

/* 반복문의 실행 횟수를 직접 센다. */
long halving(long n) {               /* i가 매번 두 배 */
    long count = 0;
    for (long i = 1; i <= n; i *= 2) count++;
    return count;
}

long triangle(long n) {              /* 안쪽 상한이 바깥 변수에 의존 */
    long count = 0;
    for (long i = 1; i <= n; i++)
        for (long j = 1; j <= i; j++) count++;
    return count;
}

long n_log_n(long n) {               /* 안쪽 상한이 n으로 고정 */
    long count = 0;
    for (long i = 1; i <= n; i++)
        for (long j = 1; j <= n; j *= 2) count++;
    return count;
}

long root(long n) {                  /* 증가량이 점점 커짐 */
    long count = 0, sum = 0;
    while (sum <= n) {
        count++;
        sum += count;
    }
    return count;
}

int main(void) {
    printf("%8s %10s %12s %10s %8s\n", "n", "halving", "triangle", "n_log_n", "root");
    for (long n = 10; n <= 10000; n *= 10)
        printf("%8ld %10ld %12ld %10ld %8ld\n", n, halving(n), triangle(n), n_log_n(n), root(n));
    return 0;
}
