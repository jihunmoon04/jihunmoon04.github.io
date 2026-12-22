---
title: "컴퓨터공학실험2 학습 가이드와 주차별 실습 목록"
course: "컴퓨터공학실험2"
week: "NOTE 00"
summary: "1~14주차 실습, 회로 설계 복습, 종합 연습으로 이어지는 학습 순서와 코드 자료를 안내한다."
updatedAt: 2026-12-22
---

**회로를 그린 뒤 예상 파형을 먼저 적는다.** 입력 하나를 골라 각 신호가 언제 바뀌는지 표시하고 테스트벤치를 실행한다. 두 결과가 다를 때는 처음 어긋난 신호부터 찾는다.

## 학습 목적에 따른 시작점

- **개념부터 공부할 때** · [FPGA와 Vivado](/archive/computer-engineering-lab-2/01-fpga-verilog/01-fpga)에서 출발해 논리식, 조합회로, 저장 소자, FSM 순서로 읽는다.
- **실습을 다시 할 때** · 아래 주차별 노트에서 입출력을 확인하고 [실습 자료실](/archive/computer-engineering-lab-2/05-final/code-library)에서 같은 버전의 RTL과 TB를 고른다.
- **설계 과정을 복습할 때** · [대입 시점](/archive/computer-engineering-lab-2/01-fpga-verilog/assignment-timing) → [무관항](/archive/computer-engineering-lab-2/logic-minimization/dont-care) → [여기표](/archive/computer-engineering-lab-2/04-sequential/ff-tables) → [회로 분석](/archive/computer-engineering-lab-2/sequential-design/circuit-analysis) → [계수기 설계](/archive/computer-engineering-lab-2/sequential-design/mod3-jk) → [검출기 설계](/archive/computer-engineering-lab-2/fsm/detector-design) 순서로 표와 식을 직접 만든다.

## 단원과 전체 코드

| 주차 | 대표 노트 | 확인할 내용 | 소스 |
|---:|---|---|---|
| 1 | [FPGA와 핀 제약](/archive/computer-engineering-lab-2/01-fpga-verilog/01-fpga) | 버튼과 LED 극성 | [보기](/archive/computer-engineering-lab-2/05-final/code/w01.html) |
| 2 | [Verilog 모듈](/archive/computer-engineering-lab-2/01-fpga-verilog/02-verilog) | 시뮬레이션 시간 | [보기](/archive/computer-engineering-lab-2/05-final/code/w02.html) |
| 3 | [AND·OR·NOT](/archive/computer-engineering-lab-2/02-gates/03-basic-gates) | 중간 출력 E·F | [보기](/archive/computer-engineering-lab-2/05-final/code/w03.html) |
| 4 | [NAND·NOR·XOR](/archive/computer-engineering-lab-2/02-gates/04-derived-gates) | 직접형과 연쇄형 | [보기](/archive/computer-engineering-lab-2/05-final/code/w04.html) |
| 5 | [드모르간 법칙](/archive/computer-engineering-lab-2/02-gates/05-demorgan) | 1비트 비교 | [보기](/archive/computer-engineering-lab-2/05-final/code/w05.html) |
| 6 | [가감산과 2421 변환](/archive/computer-engineering-lab-2/03-combinational/06-code-converter) | BCD 무관항 | [보기](/archive/computer-engineering-lab-2/05-final/code/w06.html) |
| 7 | [패리티와 비교기](/archive/computer-engineering-lab-2/03-combinational/07-parity) | 이중 오류 | [보기](/archive/computer-engineering-lab-2/05-final/code/w07.html) |
| 8 | [7세그먼트](/archive/computer-engineering-lab-2/03-combinational/08-segment) | ABCDEFG 순서와 자리 | [보기](/archive/computer-engineering-lab-2/05-final/code/w08.html) |
| 9 | [디코더와 MUX](/archive/computer-engineering-lab-2/03-combinational/09-decoder-mux) | 선택 비트 순서 | [보기](/archive/computer-engineering-lab-2/05-final/code/w09.html) |
| 10 | [4비트·BCD 가산기](/archive/computer-engineering-lab-2/03-combinational/10-arithmetic) | 캐리와 빌림 | [보기](/archive/computer-engineering-lab-2/05-final/code/w10.html) |
| 11 | [래치와 FF](/archive/computer-engineering-lab-2/04-sequential/11-storage) | 여기표 | [보기](/archive/computer-engineering-lab-2/05-final/code/w11.html) |
| 12 | [세 종류의 계수기](/archive/computer-engineering-lab-2/04-sequential/12-counter) | 미사용 상태 복구 | [보기](/archive/computer-engineering-lab-2/05-final/code/w12.html) |
| 13 | [시프트와 링](/archive/computer-engineering-lab-2/04-sequential/13-shift-register) | 되먹임과 초기값 | [보기](/archive/computer-engineering-lab-2/05-final/code/w13.html) |
| 14 | [1101 검출기](/archive/computer-engineering-lab-2/fsm/14-sequence-detector) | Mealy와 Moore | [보기](/archive/computer-engineering-lab-2/05-final/code/w14.html) |

## 자료를 읽는 기준

RTL은 설계 회로, TB는 입력과 검사를 담당한다. XDC에는 보드의 핀과 타이밍 제약이 있다. 그림의 예상 파형과 제출 시뮬레이션 캡처를 구분해 읽고, 보드에서는 신호가 켜지는 극성과 표시를 유지하는 회로도 확인한다.

실습을 마쳤다면 [점검표](/archive/computer-engineering-lab-2/05-final/quick-review)에서 약한 부분을 찾고 [개념 판단](/archive/computer-engineering-lab-2/05-final/mock-exam), [코드 완성](/archive/computer-engineering-lab-2/05-final/verilog-practice), [종합 설계](/archive/computer-engineering-lab-2/05-final/design-practice)를 차례로 풀어 본다.
