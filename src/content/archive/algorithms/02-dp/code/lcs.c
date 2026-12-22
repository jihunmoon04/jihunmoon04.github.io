#include <stdio.h>
#include <string.h>

#define MAX 64

static int L[MAX][MAX];

int lcs(const char *x, const char *y) {
    int m = (int)strlen(x), n = (int)strlen(y);
    for (int i = 0; i <= m; i++) L[i][0] = 0;
    for (int j = 0; j <= n; j++) L[0][j] = 0;
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) {
            if (x[i - 1] == y[j - 1]) L[i][j] = L[i - 1][j - 1] + 1;
            else L[i][j] = L[i - 1][j] >= L[i][j - 1] ? L[i - 1][j] : L[i][j - 1];
        }
    return L[m][n];
}

/* L 표를 거꾸로 따라가며 공통 부분 수열 하나를 out에 쓴다. */
void restore(const char *x, const char *y, char *out) {
    int i = (int)strlen(x), j = (int)strlen(y), k = L[i][j];
    out[k] = '\0';
    while (i > 0 && j > 0) {
        if (x[i - 1] == y[j - 1]) { out[--k] = x[i - 1]; i--; j--; }
        else if (L[i - 1][j] >= L[i][j - 1]) i--;
        else j--;
    }
}

/* 서열 정렬: 일치, 불일치, 공백의 점수를 합해 최대로 만든다. */
int align(const char *x, const char *y, int match, int mismatch, int gap) {
    static int S[MAX][MAX];
    int m = (int)strlen(x), n = (int)strlen(y);
    for (int i = 0; i <= m; i++) S[i][0] = i * gap;
    for (int j = 0; j <= n; j++) S[0][j] = j * gap;
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) {
            int best = S[i - 1][j - 1] + (x[i - 1] == y[j - 1] ? match : mismatch);
            if (S[i - 1][j] + gap > best) best = S[i - 1][j] + gap;
            if (S[i][j - 1] + gap > best) best = S[i][j - 1] + gap;
            S[i][j] = best;
        }
    return S[m][n];
}

int main(void) {
    const char *x = "ABCBA", *y = "BCAB";
    char out[MAX];
    int len = lcs(x, y);
    restore(x, y, out);
    printf("LCS 길이 %d: %s\n", len, out);
    for (int i = 0; i <= 5; i++) {
        for (int j = 0; j <= 4; j++) printf("%3d", L[i][j]);
        printf("\n");
    }
    printf("정렬 점수 %d\n", align("ATCG", "ACG", 2, -1, -2));
    return 0;
}
