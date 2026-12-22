---
title: "디지털 회로 학습 가이드"
course: "디지털 회로개론"
courseSlug: "digital-logic"
week: "NOTE 00"
summary: "디지털 회로개론 아카이브의 일곱 단원이 다루는 내용과 읽는 순서, 회로를 만들 때 필요한 부품을 고르는 기준을 안내한다."
updatedAt: 2026-12-23
tags: ["디지털 회로"]
---

이 아카이브는 디지털 회로개론에서 배운 내용을 **개념과 회로**를 중심으로 정리한 학습 노트다. 글마다 대상 하나를 정의하고, 왜 필요한지와 어떻게 동작하는지를 작은 예제로 추적한 뒤 확인 문제로 마친다.

## 단원

| 단원 | 다루는 내용 |
|---|---|
| [1. 수와 코드](/archive/digital-logic/01-number-codes/number-systems) | 진법 변환, 2의 보수와 오버플로, 해밍 코드 |
| [2. 부울 대수와 게이트](/archive/digital-logic/02-boolean/boolean-algebra) | 부울 대수의 법칙, 정준형, 섀넌 전개, NAND 회로, 잡음 여유와 지연 |
| [3. 논리식 최소화](/archive/digital-logic/03-minimization/prime-implicants) | 주항, 카르노 맵, Quine–McCluskey, 주항 표, 다중 출력 |
| [4. 조합회로](/archive/digital-logic/04-combinational/adders) | 가산기, BCD, 비교기, 디코더, 인코더, 멀티플렉서, PLD |
| [5. 래치와 플립플롭](/archive/digital-logic/05-flip-flops/latches) | 래치와 타이밍, 마스터–슬레이브, 에지 트리거, 특성 방정식, 레지스터 |
| [6. 카운터](/archive/digital-logic/06-counters/binary-counters) | 리플과 동기, mod-m, 링·존슨·그레이 |
| [7. 동기 순차회로](/archive/digital-logic/07-sequential/analysis) | 밀리와 무어, 거짓 출력, 상태도 설계, 상태 축소, 상태 할당 |

앞의 네 단원은 현재의 입력만으로 출력이 정해지는 **조합회로**, 뒤의 세 단원은 과거를 기억하는 **순차회로**를 다룬다. 2단원의 정준형과 3단원의 카르노 맵은 이후의 모든 설계에서 쓰이므로 먼저 익힌다.

## 두 가지 설계 절차

| 조합회로 | 순차회로 |
|---|---|
| 1. 입력과 출력을 비트로 정한다 | 1. 기억할 정보를 [상태](/archive/digital-logic/07-sequential/state-diagrams)로 정한다 |
| 2. [진리표](/archive/digital-logic/02-boolean/canonical-forms)를 만든다 | 2. [상태를 축소](/archive/digital-logic/07-sequential/state-reduction)하고 [비트를 할당](/archive/digital-logic/07-sequential/state-assignment)한다 |
| 3. 출력마다 식을 [최소화](/archive/digital-logic/03-minimization/minimal-sums)한다 | 3. [여기표](/archive/digital-logic/05-flip-flops/characteristic-equations)로 플립플롭의 입력식을 구한다 |
| 4. 게이트로 옮긴다 | 4. 입력식과 출력식을 조합회로로 만든다 |

순차회로의 마지막 두 단계는 다시 조합회로의 설계다.

## 하려는 일에 맞는 부품

| 하려는 일 | 부품 |
|---|---|
| 번호에 해당하는 선 하나를 켠다 | [디코더](/archive/digital-logic/04-combinational/decoder) |
| 켜진 선의 번호를 알아낸다 | [우선순위 인코더](/archive/digital-logic/04-combinational/encoder) |
| 여러 신호 중 하나를 고른다 | [멀티플렉서](/archive/digital-logic/04-combinational/multiplexer) |
| 여러 함수를 칩 하나에 넣는다 | [PROM, PLA, PAL](/archive/digital-logic/04-combinational/programmable-logic) |
| 여러 비트를 저장하거나 옮긴다 | [레지스터](/archive/digital-logic/05-flip-flops/registers) |
| 정해진 순서로 센다 | [카운터](/archive/digital-logic/06-counters/modulo-counters) |

헷갈리기 쉬운 짝은 함께 읽으면 좋다.

- 마지막 캐리와 오버플로: [보수와 부호 있는 수](/archive/digital-logic/01-number-codes/complements), [가산기와 감산기](/archive/digital-logic/04-combinational/adders)
- 비중복 식과 최소식: [주항과 최소식](/archive/digital-logic/03-minimization/prime-implicants)
- 래치와 플립플롭: [래치](/archive/digital-logic/05-flip-flops/latches), [에지 트리거 플립플롭](/archive/digital-logic/05-flip-flops/edge-triggered)
- 특성 방정식과 여기표: [특성 방정식과 여기표](/archive/digital-logic/05-flip-flops/characteristic-equations)
- 밀리와 무어: [동기 순차회로의 분석](/archive/digital-logic/07-sequential/analysis), [상태도 설계](/archive/digital-logic/07-sequential/state-diagrams)

## 표기

- 보수는 $x'$로, 곱은 $xy$로, 합은 $x + y$로 적는다. 강의와 교재에서 $\overline{x}$로 적는 것과 같다.
- 여러 비트는 가장 높은 자리를 왼쪽에 적는다. 첨자가 0인 비트가 가장 낮은 자리다.
- 표의 X는 입력이 0과 1 어느 쪽이든 된다는 뜻이고, –는 출력을 정하지 않아도 된다는 뜻이다.
- $Q^+$는 다음 클록 에지가 지난 뒤의 Q다.

Verilog로 구현하고 보드에서 확인하는 과정은 [컴퓨터공학실험2](/archive/computer-engineering-lab-2/start)에서 다룬다.
