---
title: 'Calliope'
tagline: '실수의 원인을 설명하고 실전 기보에서 중반 전략을 찾는 체스 AI 복기 도구'
status: 'SHIPPED'
backdrop: city
period: '2026.09 — 2026.12'
stack: ['Python', 'Stockfish', 'python-chess', 'SQLite', 'Claude']
repoUrl: 'https://github.com/jihunmoon04/Calliope/tree/calliope-final'
draft: false
featured: true
order: 2
---

LLM으로 체스 대국을 해설하는 에이전트를 만들어 보고 싶었다. 그렇게 만든 칼리오페는 끝난 대국의 기보를 받아 두 가지 질문에 답한다.

- **왜 이 수가 실수였을까?** Stockfish의 수순과 기물의 공격·수비 관계를 코드로 확인한다. LLM은 수를 두기 전후에 무엇이 달라졌는지 설명한다.
- **뚜렷한 실수가 없다면 어떤 계획을 세울까?** 마스터 대국에서 비슷한 국면을 검색한다. LLM은 두 보드의 차이를 고려해 참고할 만한 전략을 제시한다.

[![칼리오페 복기 화면. 왼쪽 체스판에 백의 64.Kf7 직후 국면이 보이고, 가운데에 이 수의 판정과 해설이 표시된다. 오른쪽에는 대국 전체의 수순이 있다.](./screens/review.png)](./screens/review.png)

*백이 64.Kf7을 둔 장면. 오른쪽 기보에서 수를 선택하면 체스판과 해설이 함께 바뀐다.*

8대국 24장면을 대상으로 한 블라인드 평가에서 **100문장당 오답이 49.1개에서 9.1개로 줄었다.** 같은 모델에 기보만 제공한 경우와 칼리오페의 해설을 비교한 결과다.
