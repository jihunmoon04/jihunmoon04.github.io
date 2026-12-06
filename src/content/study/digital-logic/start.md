---
title: '기말 대비 학습 안내'
course: '디지털 회로개론'
courseSlug: 'digital-logic'
week: '00'
summary: 'Lecture 13~21 해설의 학습 순서와, 막힌 풀이 단계에서 바로 찾아볼 수 있는 예제를 정리합니다.'
updatedAt: 2026-12-06
tags: ['디지털회로개론', '기말고사', '학습안내']
---

이 사이트의 디지털 회로개론 해설(Lecture 13~21)은 **조합 논리 모듈(MSI·PLD)** 에서 출발해 **래치·플립플롭과 레지스터**를 거쳐 **카운터와 동기 순차회로(Mealy·Moore) 분석**으로 이어진다. 각 주제는 진리표·논리식·회로도·상태표·타이밍도 사이의 상호 변환과 검산 절차를 중심으로 정리했다.

## 막힌 부분부터 찾아보기

- [초기 상태에 따라 101 검출 결과가 왜 달라지나?](/study/digital-logic/06-counters-and-fsm/03-synchronous-fsm-analysis#detect-101)
- [회로도의 게이트를 보고 플립플롭 입력식을 어떻게 쓰나?](/study/digital-logic/06-counters-and-fsm/03-synchronous-fsm-analysis#read-circuit)
- [짧은 Mealy 출력 펄스는 왜 출력열에 안 보이나?](/study/digital-logic/06-counters-and-fsm/03-synchronous-fsm-analysis#false-output)
- [mod-10 카운터에서 9는 어느 에지에 0으로 바뀌나?](/study/digital-logic/06-counters-and-fsm/01-counters#mod10-example)
- [같은 D 입력을 래치와 플립플롭에 넣으면 언제 따라가나?](/study/digital-logic/05-latches-and-flipflops/02-flipflops#same-d-waveform)
- [BCD에서 왜 6을 더하고, MUX 데이터 입력은 어떻게 정하나?](/study/digital-logic/04-combinational-msi/03-bcd-comparator-msi#bcd-example) · [MUX 예제로 이동](/study/digital-logic/04-combinational-msi/03-bcd-comparator-msi#mux-example)

## 다른 핵심 예제

- **조합회로** · [같은 4비트 결과의 캐리와 오버플로 읽기](/study/digital-logic/04-combinational-msi/01-adders-and-subtractors#carry-vs-overflow) · [두 자리 캐리를 한 식으로 펼치기](/study/digital-logic/04-combinational-msi/02-carry-lookahead#lookahead-two-bits) · [같은 함수를 PROM·PLA·PAL에 연결하기](/study/digital-logic/04-combinational-msi/04-pld-prom-pla-pal#pld-same-functions)
- **순차회로** · [래치가 닫히는 시각에서 셋업과 홀드 판정하기](/study/digital-logic/05-latches-and-flipflops/01-latches-and-timing#latch-close-window) · [시프트 레지스터의 에지 하나 추적하기](/study/digital-logic/05-latches-and-flipflops/03-registers-and-shift#shift-one-edge) · [피드백 한 비트로 카운터 상태 구하기](/study/digital-logic/06-counters-and-fsm/02-special-counters#counter-feedback)

## 단원 구성과 강의 대응

| 단원 | 기사 | 강의 범위 | 핵심 주제와 검산 포인트 |
| :--- | :--- | :--- | :--- |
| **3-A1 · 조합 회로 · MSI** | [가산기, 감산기와 2의 보수 가감산 회로](/study/digital-logic/04-combinational-msi/01-adders-and-subtractors) | Lec 13 | 전가산기·리플 캐리, 전감산기, $Y_i=B_i\oplus S$·$c_0=S$ 가감산기, unsigned $c_4$·signed $V=c_3\oplus c_4$ |
| | [캐리 룩어헤드 가산기와 블록 고속 가산기](/study/digital-logic/04-combinational-msi/02-carry-lookahead) | Lec 13 | $g_i=x_iy_i$, $p_i=x_i+y_i$, 병렬 캐리 전개($c_4$: 3 대 8, 합: 4 대 7단계), 4비트 블록 $G, P$와 $c_8$ |
| | [BCD 가산기, 비교기, 디코더·인코더와 멀티플렉서](/study/digital-logic/04-combinational-msi/03-bcd-comparator-msi) | Lec 14 | $+6$ 보정과 세 캐리($K, c_4, C_{\text{out}}$), 비교기·전가산기 대응, 우선순위 인코더, MUX 함수 분해 |
| | [프로그래머블 논리 소자: PROM, PLA, PAL](/study/digital-logic/04-combinational-msi/04-pld-prom-pla-pal) | Lec 14–15 | 고정·가변 배열, PROM 워드, PLA 곱항 공유와 T/C 극성, PAL 고정 OR과 외부 피드백 |
| **3-A2 · 래치 · 플립플롭** | [래치의 동작과 타이밍 제약](/study/digital-logic/05-latches-and-flipflops/01-latches-and-timing) | Lec 15–16 | NOR·NAND·게이트형 SR/D 래치, 금지 입력 해제와 준안정, $t_{pLH}/t_{pHL}$, $t_{w(\min)}$, $t_{su}/t_h$ |
| | [플립플롭: 마스터–슬레이브, 에지 트리거와 특성방정식](/study/digital-logic/05-latches-and-flipflops/02-flipflops) | Lec 17–18 | 마스터–슬레이브 SR/JK, 0·1 포착 현상, 에지 트리거 D·T, 특성방정식과 여기표 |
| | [레지스터, 시프트 레지스터와 카운터 상태도](/study/digital-logic/05-latches-and-flipflops/03-registers-and-shift) | Lec 17–18 | SISO/SIPO/PISO/PIPO, 4:1 MUX 범용 시프트 레지스터($S_1S_0$), 카운터 상태도·모듈러스 |
| **3-A3 · 카운터 · 순차회로** | [리플 카운터, 동기 카운터와 모듈러스 확장](/study/digital-logic/06-counters-and-fsm/01-counters) | Lec 20 | 리플 과도값과 $n\,t_{pd}$, 동기 카운터 $T$ 조건, 병렬 로드 mod-$m$과 미사용 상태, `CO` 확장 |
| | [링, 존슨(트위스티드 링)과 그레이 코드 카운터](/study/digital-logic/06-counters-and-fsm/02-special-counters) | Lec 20 | 원핫 링(mod-$n$), 존슨(mod-$2n$) 및 mod-7 변형, 3비트 그레이 코드의 1비트 전이 |
| | [동기 순차회로 분석: Mealy·Moore 모델과 거짓 출력](/study/digital-logic/06-counters-and-fsm/03-synchronous-fsm-analysis) | Lec 20–21 | 여기식→전이표→상태표→상태도, Mealy·Moore 비교, 입력열 추적과 Mealy 거짓 출력 |

## 학습 및 검산 원칙

1. **표현 간 상호 변환**: 진리표, 부울식, 회로도, 여기표·전이표·상태표·상태도 중 한 형태만 읽지 않고 다른 형태로 직접 옮겨 본다.
2. **회로도와 시뮬레이터**: 해당 개념의 회로도에서 입력선·출력선·클록 또는 되먹임 경로를 먼저 찾는다. 인터랙티브 그림에서 입력과 클록을 바꿔 본문의 손계산과 일치하는지 확인한다.
3. **자료 없이 인출**: 각 기사 끝의 `스스로 확인하기` 문항을 종이에 먼저 풀고, 계산 근거와 검산 과정까지 적은 뒤 풀이를 펼쳐 확인한다.

> **기말 범위 기준**: 12월 2일자 강의 공지에 따르면 12월 7일까지 실제로 다룬 내용이 범위이며, 중간고사에 출제된 주제는 제외된다. 위 표는 이 사이트에 실린 해설의 강의 대응표다.
