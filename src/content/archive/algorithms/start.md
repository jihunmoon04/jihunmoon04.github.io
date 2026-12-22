---
title: "알고리즘 학습 가이드"
course: "알고리즘 설계와 분석"
courseSlug: "algorithms"
week: "NOTE 00"
summary: "알고리즘 아카이브의 여섯 단원이 다루는 내용과 읽는 순서, 문제에 맞는 설계 기법을 고르는 기준을 안내한다."
updatedAt: 2026-12-22
tags: ["알고리즘"]
---

이 아카이브는 알고리즘 설계와 분석 과목에서 배운 내용을 **문제와 설계 기법**을 중심으로 정리한 학습 노트다. 글마다 문제 하나를 정의하고, 핵심 아이디어와 그것이 항상 맞는 이유, 비용을 차례로 설명한다.

## 단원

| 단원 | 다루는 내용 |
|---|---|
| [1. 분석과 정렬](/archive/algorithms/01-analysis/asymptotic-notation) | 점근 표기, 재귀식과 합병 정렬, 최대 부분합, 기초 정렬, 퀵 정렬과 선택, 힙과 힙 정렬, 최근접 점 쌍 |
| [2. 동적 계획법](/archive/algorithms/02-dp/design) | 설계 절차, 격자 경로, 구간 DP, 두 문자열의 비교, 최대 부분합과 LIS, 배낭 문제 |
| [3. 그리디](/archive/algorithms/03-greedy/exchange-argument) | 그리디가 성립하는 조건, 허프만 코드, 구간 선택과 스케줄링, 마감이 있는 작업 |
| [4. 그래프 탐색과 최단 경로](/archive/algorithms/04-graphs/representation) | 저장 방법, BFS, DFS, 다익스트라, 플로이드–워셜 |
| [5. 최소 신장 트리](/archive/algorithms/05-mst/cut-property) | 컷 정리, 크루스칼과 서로소 집합, 프림 |
| [6. 계산 복잡도](/archive/algorithms/06-complexity/reductions) | NP-완전과 다항 시간 환원 |

1단원의 점근 표기와 재귀식은 모든 글에서 사용하므로 먼저 읽는다. 최대 부분합은 같은 문제를 점점 빠르게 푸는 과정을 보여 주므로 그다음에 읽기 좋다. 5단원의 두 알고리즘은 3단원의 교환 논증을, 6단원은 2단원의 배낭 문제를 바탕으로 한다.

## 문제에 맞는 기법 고르기

| 문제의 특징 | 살펴볼 기법 |
|---|---|
| 겹치지 않는 작은 문제로 나뉜다 | [분할 정복](/archive/algorithms/01-analysis/recurrences) |
| 같은 작은 문제가 여러 번 나온다 | [동적 계획법](/archive/algorithms/02-dp/design) |
| 지금의 선택을 포함하는 최적해가 있음을 증명할 수 있다 | [그리디](/archive/algorithms/03-greedy/exchange-argument) |
| 가장 작은 값을 반복해서 꺼낸다 | [힙](/archive/algorithms/01-analysis/heaps) |
| 두 원소가 같은 묶음인지 반복해서 묻는다 | [서로소 집합](/archive/algorithms/05-mst/kruskal) |

정렬은 조건에 따라 고른다.

| 조건 | 알고리즘 |
|---|---|
| 배열이 작거나 거의 정렬되어 있다 | [삽입 정렬](/archive/algorithms/01-analysis/basic-sorts) |
| 크기가 같은 원소의 순서를 지켜야 한다 | [합병 정렬](/archive/algorithms/01-analysis/recurrences) |
| 추가 배열 없이 평균적으로 빨라야 한다 | [퀵 정렬](/archive/algorithms/01-analysis/partition) |
| 추가 배열 없이 최악에도 $\Theta(n\log n)$이어야 한다 | [힙 정렬](/archive/algorithms/01-analysis/heaps) |

그래프에서 무엇을 구하는지에 따라 알고리즘이 달라진다.

| 구하려는 것 | 조건 | 알고리즘 |
|---|---|---|
| 간선 수가 가장 적은 경로 | 가중치가 없다 | [BFS](/archive/algorithms/04-graphs/bfs) |
| 연결 요소, 사이클, 이분 그래프 판정 | | [DFS](/archive/algorithms/04-graphs/dfs) |
| 한 정점에서 출발하는 최단 경로 | 가중치가 0 이상이다 | [다익스트라](/archive/algorithms/04-graphs/dijkstra) |
| 모든 쌍의 최단 경로 | 음수 사이클이 없다 | [플로이드–워셜](/archive/algorithms/04-graphs/floyd-warshall) |
| 모든 정점을 잇는 가장 가벼운 간선들 | 연결된 무방향 그래프다 | [크루스칼](/archive/algorithms/05-mst/kruskal), [프림](/archive/algorithms/05-mst/prim) |

## 예제 코드 실행하기

글 끝의 예제 코드는 하나의 C 파일로 바로 실행할 수 있다.

```bash
gcc -std=c11 -Wall -Wextra -o demo kruskal.c -lm
./demo
```

본문의 코드는 핵심 부분만 옮긴 것이고, 자료를 준비하고 결과를 출력하는 부분은 내려받는 파일에 있다. 모든 알고리즘은 무작위로 만든 작은 입력에서 가능한 경우를 모두 확인한 답이나 다른 방법으로 구한 답과 대조했다.
