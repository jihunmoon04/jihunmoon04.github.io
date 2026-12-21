---
title: '6. 그래프 알고리즘'
course: '알고리즘 설계와 분석'
courseSlug: 'algorithms'
week: '01'
summary: '그래프 탐색, 최단 경로, 최소 신장 트리가 각각 무엇을 구하는지 비교하고 6장의 학습 순서를 정리합니다.'
updatedAt: 2026-12-04
tags: ['그래프', '그래프 탐색', '최단 경로', '최소 신장 트리']
---

도시와 도로를 그래프로 나타냈다고 하자. 어느 도시까지 갈 수 있는지, 출발점에서 목적지까지 얼마나 걸리는지, 모든 도시를 연결하는 데 도로 건설비가 최소 얼마인지에 따라 필요한 알고리즘이 달라진다. 그래프를 풀 때는 정점과 간선의 뜻부터 정하고, **도달 가능성·경로 비용·연결망 비용 중 무엇을 구하는지** 확인한다.

## 그래프에서 무엇을 구하고 싶은가?

| 질문 | 알고리즘 | 결과 |
| :--- | :--- | :--- |
| 출발점에서 어디까지 갈 수 있는가? | DFS 또는 BFS | 방문한 정점과 탐색 트리 |
| 출발점에서 간선을 최소 몇 번 건너야 하는가? | BFS | 출발점에서 각 정점까지의 최소 간선 수 |
| 출발점 하나에서 각 정점까지의 최소 비용은 얼마인가? | 다익스트라 (가중치가 음이 아닐 때) | 출발점 기준 최단 거리와 경로 |
| 모든 출발점과 도착점 사이의 최소 비용은 얼마인가? | 플로이드–워셜 (음수 사이클이 없을 때) | 정점 쌍별 최단 거리와 경로 |
| 모든 정점을 연결하려면 어떤 간선을 골라야 총비용이 가장 작은가? | 크루스칼 또는 프림 (연결된 무방향 그래프) | 간선 가중치 합이 최소인 신장 트리 |

최단 경로 트리와 최소 신장 트리는 같은 그래프에서 다른 답을 낼 수 있다. 무방향 삼각형에서 $AB=3$, $AC=3$, $BC=1$이라면, $A$에서 $B$와 $C$까지의 최단 경로는 각각 직접 연결된 간선을 사용한다. 이 둘을 모은 트리의 총비용은 $6$이다. 모든 정점을 연결하는 비용을 최소화하려면 $BC$와 $AB$를 골라 총비용을 $4$로 줄일 수 있다. 이 트리 안에서 $A$에서 $C$로 가는 비용은 $4$가 된다.

## 앞 장의 설계 기법은 어디에서 쓰일까?

- [4장의 다이내믹 프로그래밍](/archive/algorithms/04-dp/01-foundations/dp-overview)에서는 상태가 허용하는 선택의 범위를 정했다. 플로이드–워셜에서는 **중간 정점으로 쓸 수 있는 정점의 범위**가 상태의 일부다.
- [5장의 그리디 방법](/archive/algorithms/05-greedy/01-basics/greedy-overview)에서는 지금 선택이 최적해로 이어진다는 근거가 필요했다. 최소 신장 트리에서는 **컷을 건너는 최소 가중치 간선**이, 다익스트라에서는 **미확정 정점 중 가장 작은 거리 추정값**이 그리디 선택의 기준이다.
- [5.7절의 서로소 집합](/archive/algorithms/05-greedy/02-scheduling/disjoint-sets)은 크루스칼에서 두 정점이 이미 같은 트리에 속하는지 판별하는 데 쓰인다.

## 6장 구성

| 단원 | 번호 | 주제 | 강의자료 범위 |
| :--- | :--- | :--- | :--- |
| **그래프 표현·탐색과 모든 쌍 최단 경로** | 6 | 그래프 문제의 개요 | 강의 6 p.3–4, p.14–15, p.50 |
| | 6.1 | [그래프의 정의와 표현](/archive/algorithms/06-graphs/01-search-and-all-pairs/graph-representation) | 강의 6 p.5–15 |
| | 6.2 | [깊이 우선 탐색 (DFS)](/archive/algorithms/06-graphs/01-search-and-all-pairs/dfs) | 강의 6 p.14–19 |
| | 6.3 | [너비 우선 탐색 (BFS)](/archive/algorithms/06-graphs/01-search-and-all-pairs/bfs) | 강의 6 p.14–15, p.20–21, p.52 |
| | 6.4 | [플로이드–워셜 알고리즘 (Floyd–Warshall)](/archive/algorithms/06-graphs/01-search-and-all-pairs/floyd-warshall) | 강의 6 p.22–26 |
| **최소 신장 트리와 단일 출발점 최단 경로** | 6.5 | [최소 신장 트리와 컷 정리 (MST & Cut Property)](/archive/algorithms/06-graphs/02-mst-and-shortest-paths/mst-cut-property) | 강의 6 p.27–37 |
| | 6.6 | [크루스칼 알고리즘 (Kruskal)](/archive/algorithms/06-graphs/02-mst-and-shortest-paths/kruskal) | 강의 6 p.36, p.38–42 |
| | 6.7 | [프림 알고리즘 (Prim)](/archive/algorithms/06-graphs/02-mst-and-shortest-paths/prim) | 강의 6 p.37, p.43–49 |
| | 6.8 | [다익스트라 알고리즘 (Dijkstra)](/archive/algorithms/06-graphs/02-mst-and-shortest-paths/dijkstra) | 강의 6 p.50–63 |

---

**강의자료 6 p.3–4, p.14–15, p.50** · 그래프 알고리즘의 주요 문제와 최단 경로 문제의 분류. 삼각형 비교는 설명을 위해 구성한 예제다.
