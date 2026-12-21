---
title: '기말 대비 학습 안내'
course: '디지털 회로개론'
courseSlug: 'digital-logic'
week: '00'
summary: 'Lecture 13~22 해설의 17개 상세 학습 문서 순서와, 회로도·타이밍·검산 단계별로 바로 찾아볼 수 있는 핵심 예제를 정리합니다.'
updatedAt: 2026-12-07
tags: ['디지털회로개론', '기말고사', '학습안내']
---

이 사이트의 디지털 회로개론 해설(Lecture 13~22)은 총 **17개 문서, 60장의 인라인 회로도(SVG), 17개의 인터랙티브 시뮬레이터**로 구성되어 있다. **조합 논리 모듈(MSI·PLD)** 에서 출발해 **래치·플립플롭과 레지스터**를 거쳐 **카운터와 동기 순차회로(Mealy·Moore) 분석·설계** 로 이어지며, 각 주제는 회로도의 배선 추적 · 진리표/상태표 · 타이밍도 · 시험 함정 검산 순서로 정리했다.

## 막힌 부분부터 찾아보기

- [초기 상태에 따라 101 검출 결과가 왜 달라지나?](/archive/digital-logic/06-counters-and-fsm/04-fsm-behavior-and-false-outputs#detect-101)
- [회로도의 게이트를 보고 플립플롭 입력식을 어떻게 쓰나?](/archive/digital-logic/06-counters-and-fsm/03-fsm-models-and-analysis#read-circuit)
- [짧은 Mealy 출력 펄스는 왜 출력열에 안 보이나?](/archive/digital-logic/06-counters-and-fsm/04-fsm-behavior-and-false-outputs#false-output)
- [문장 명세를 어떻게 Mealy 상태도(직렬 가산기·시퀀스 인식기)로 옮기나?](/archive/digital-logic/06-counters-and-fsm/05-fsm-synthesis-and-reduction#spec-to-state-diagram) · [함의표 Pass 2 & 최소 상태표](/archive/digital-logic/06-counters-and-fsm/05-fsm-synthesis-and-reduction#implication-table)
- [mod-10 카운터에서 9는 어느 에지에 0으로 바뀌나?](/archive/digital-logic/06-counters-and-fsm/01-counters#mod10-example)
- [Master-Slave JK에서 0/1 포착(Catching)이 왜 일어나나?](/archive/digital-logic/05-latches-and-flipflops/03-master-slave-ff#catching-puzzle)
- [같은 D 입력을 래치와 에지 플립플롭에 넣으면 언제 따라가나?](/archive/digital-logic/05-latches-and-flipflops/04-edge-triggered-ff#same-d-waveform)
- [BCD에서 왜 6을 더하고, MUX 선택선 순서 함정은 어떻게 피하나?](/archive/digital-logic/04-combinational-msi/03-bcd-and-comparator#bcd-example) · [MUX 예제로 이동](/archive/digital-logic/04-combinational-msi/05-multiplexers#mux-example)

## 다른 핵심 예제

- **조합회로 (MSI · PLD)** · [같은 4비트 결과의 캐리와 오버플로 읽기](/archive/digital-logic/04-combinational-msi/01-adders-and-subtractors#carry-vs-overflow) · [두 자리 캐리를 한 식으로 펼치기](/archive/digital-logic/04-combinational-msi/02-carry-lookahead#lookahead-two-bits) · [같은 함수를 PROM·PLA·PAL에 연결하기](/archive/digital-logic/04-combinational-msi/06-pld-prom-pla-pal#pld-same-functions)
- **래치 · 플립플롭 · 레지스터** · [NOR vs NAND SR 래치와 금지 상태 해제 경쟁](/archive/digital-logic/05-latches-and-flipflops/01-bistable-and-latches#sr-hold) · [래치가 닫히는 시각에서 셋업과 홀드 판정하기](/archive/digital-logic/05-latches-and-flipflops/02-latch-timing#latch-close-window) · [시프트 레지스터의 에지 하나 추적하기](/archive/digital-logic/05-latches-and-flipflops/05-registers-and-shift#shift-one-edge)
- **카운터 · 순차회로 (FSM)** · [피드백 한 비트로 링·존슨 카운터 상태 구하기](/archive/digital-logic/06-counters-and-fsm/02-special-counters#counter-feedback) · [그레이 코드 카운터의 다음 비트 판별하기](/archive/digital-logic/06-counters-and-fsm/02-special-counters#gray-next-bit) · [상태 할당 인접 규칙과 FF 여기표 변환하기](/archive/digital-logic/06-counters-and-fsm/06-state-assignment-and-excitation#state-assignment-rules)

## 단원 구성과 강의 대응 (총 17편)

| 단원 | 기사 | 강의 범위 | 핵심 주제와 회로·검산 포인트 |
| :--- | :--- | :--- | :--- |
| **조합회로와 MSI** | [1. 가산기·감산기와 2의 보수 가감산기](/archive/digital-logic/04-combinational-msi/01-adders-and-subtractors) | LEC 13 | FA·FS 카르노맵, 4비트 RCA 병목, XOR 제어 가감산기와 $C$ vs $V=c_3 \oplus c_4$ |
| | [2. 캐리 룩어헤드 가산기(CLA)](/archive/digital-logic/04-combinational-msi/02-carry-lookahead) | LEC 13 | $p_i=x_i+y_i$(OR) vs $h_i$, 4게이트 지연, 16비트 1단(10) vs 2단 계층형 CLG(6~8) |
| | [3. BCD 가산기와 반복 크기 비교기](/archive/digital-logic/04-combinational-msi/03-bcd-and-comparator) | LEC 14 | $K+P_3P_2+P_3P_1$ 검출과 $P_3P_0$ 함정, 2차 $c_4$ 버림, LSB→MSB 비교기 $(0,1,0)$ 초기화 |
| | [4. 디코더·DMUX·우선순위 인코더](/archive/digital-logic/04-combinational-msi/04-decoders-and-encoders) | LEC 14 | AND/NAND 디코더 + OR/NOR/NAND/AND 4공식, $5\times\text{2:4}$ 트리, `Valid` 우선순위 인코더 |
| | [5. 멀티플렉서(MUX)와 함수 구현](/archive/digital-logic/04-combinational-msi/05-multiplexers) | LEC 14 | p.32 `I₃S₁S₀` 교정, K-map 그레이 순서·선택선 함정, `4:1 + 2:1` MUX 트리 4변수 구현 |
| | [6. 프로그램 가능 논리 소자(PLD)](/archive/digital-logic/04-combinational-msi/06-pld-prom-pla-pal) | LEC 14–15 | 퓨즈 표기(게이트 안 $\times=0$), $2^3\times2$ PROM, PLA 공유·XOR 극성, PAL 외부 피드백 |
| **래치 · 플립플롭 · 레지스터** | [1. 쌍안정 소자와 래치](/archive/digital-logic/05-latches-and-flipflops/01-bistable-and-latches) | LEC 15–16 | 쌍안정·준안정, NOR SR vs NAND $\overline{S}\overline{R}$, 금지 해제 경쟁, 게이트형 D 투명성 |
| | [2. 래치 타이밍 제약](/archive/digital-logic/05-latches-and-flipflops/02-latch-timing) | LEC 16 | $t_{\text{PLH}}/t_{\text{PHL}}$, 최소 펄스 폭 $t_W$, $C$ 하강 에지 셋업($t_{SU}$)·홀드($t_H$) 위반 |
| | [3. Master-Slave 플립플롭](/archive/digital-logic/05-latches-and-flipflops/03-master-slave-ff) | LEC 17 | 토글 발진 해소, 2단계 래치 구조, JK 0/1 포착(Catching) 문제와 입력 변경 규칙 |
| | [4. 에지 트리거 FF와 특성 방정식](/archive/digital-logic/05-latches-and-flipflops/04-edge-triggered-ff) | LEC 17–18 | 6-NAND 에지 검출 D FF 내부 추적, 래치 vs 에지 파형, SR/JK/D/T 특성 방정식 |
| | [5. 레지스터와 범용 시프트 레지스터](/archive/digital-logic/05-latches-and-flipflops/05-registers-and-shift) | LEC 17–18 | 병렬 로드 MUX 제어, SISO/SIPO/PIPO, USR 4모드(`S₁S₀`), 비선형 카운터 변환 |
| **카운터 · 순차회로 (FSM)** | [1. 리플·동기 카운터와 모듈러스 확장](/archive/digital-logic/06-counters-and-fsm/01-counters) | LEC 20 | 리플 T FF vs 74163 `ENT`/`ENP`/`CLR`/`LOAD`, mod-10 리셋 vs 로드 비교 |
| | [2. 링·존슨·그레이 코드 카운터](/archive/digital-logic/06-counters-and-fsm/02-special-counters) | LEC 20 | $n$상태 링 vs $2n$상태 존슨(`Q_0'`), 디코딩 AND 2입력, 3비트 그레이 코드 카운터 |
| | [3. 동기 순차회로 모델과 회로 분석](/archive/digital-logic/06-counters-and-fsm/03-fsm-models-and-analysis) | LEC 20–21 | Mealy vs Moore 구조, 회로도→입력식→상태표→상태도, Example 7.2 6단계 완전 추적 |
| | [4. 101 패턴 검출기와 Mealy 거짓 출력](/archive/digital-logic/06-counters-and-fsm/04-fsm-behavior-and-false-outputs) | LEC 21 | 초기 상태에 따른 출력열 차이, 비완전 명시·단자 동작, 비동기 $X$ 글리치와 False Output |
| | [5. 동기 순차회로 설계 I (상태 축소·함의표)](/archive/digital-logic/06-counters-and-fsm/05-fsm-synthesis-and-reduction) | LEC 22 (기말범위) | 명세→상태도(Fig. 7.12/7.15), 함의표 Pass 1/2(`(C,E)`), 열 스캔→최소 상태표(Table 7.14) |
| | [6. 동기 순차회로 설계 II (상태 할당·여기표)](/archive/digital-logic/06-counters-and-fsm/06-state-assignment-and-excitation) | LEC 22 (후속설계) | 인접 규칙 I·II·III, K-맵 6단계 배치, 4변수 전이 K-맵, 미사용 상태와 Table 7.18 적용표 |
