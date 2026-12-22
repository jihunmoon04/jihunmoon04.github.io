#include <stdio.h>
#include <string.h>

#define MAX 64

typedef struct { int freq, left, right; char symbol; } Node;

static Node node[2 * MAX];
static int heap[MAX + 1], heap_size, nodes;

static int lighter(int x, int y) { return node[x].freq < node[y].freq; }

static void push(int id) {
    int i = ++heap_size;
    for (; i > 1 && lighter(id, heap[i / 2]); i /= 2) heap[i] = heap[i / 2];
    heap[i] = id;
}

static int pop(void) {
    int top = heap[1], last = heap[heap_size--], i = 1;
    while (2 * i <= heap_size) {
        int c = 2 * i;
        if (c < heap_size && lighter(heap[c + 1], heap[c])) c++;
        if (!lighter(heap[c], last)) break;
        heap[i] = heap[c];
        i = c;
    }
    heap[i] = last;
    return top;
}

/* 트리의 루트 번호를 돌려주고, 전체 비트 수를 *bits에 쓴다. n ≥ 2 */
int huffman(const char symbol[], const int freq[], int n, long *bits) {
    heap_size = nodes = 0;
    *bits = 0;
    for (int i = 0; i < n; i++) {
        node[nodes] = (Node){freq[i], -1, -1, symbol[i]};
        push(nodes++);
    }
    while (heap_size > 1) {
        int u = pop(), v = pop();                /* 가장 가벼운 두 트리 */
        node[nodes] = (Node){node[u].freq + node[v].freq, u, v, 0};
        *bits += node[nodes].freq;
        push(nodes++);
    }
    return pop();
}

static void print_codes(int id, char *code, int depth) {
    if (node[id].left < 0) {
        code[depth] = '\0';
        printf("  %c(%d): %s\n", node[id].symbol, node[id].freq, code);
        return;
    }
    code[depth] = '0'; print_codes(node[id].left, code, depth + 1);
    code[depth] = '1'; print_codes(node[id].right, code, depth + 1);
}

int main(void) {
    int freq[] = {5, 10, 12, 16, 17, 25};
    char code[MAX];
    long bits;
    int root = huffman("becadf", freq, 6, &bits);
    printf("전체 %ld비트\n", bits);
    print_codes(root, code, 0);
    return 0;
}
