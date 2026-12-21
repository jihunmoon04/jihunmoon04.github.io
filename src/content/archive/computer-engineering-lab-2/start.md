---
title: "학습 가이드"
course: '컴퓨터공학실험2'
week: 'WEEK 00'
summary: "1~13주차에 설계한 회로를 파형과 보드에서 검증하고 유형별 연습 문제를 푼다."
updatedAt: 2026-12-03
---


이 과목에서는 **회로의 요구사항을 Verilog로 옮기고, 테스트벤치와 FPGA 보드에서 같은 동작을 확인**한다. 먼저 RTL의 포트와 결과를 자기 말로 설명하고, 입력을 한 줄씩 바꾸며 파형을 손으로 예측한다. 코드와 보드 제약을 확인한 뒤, 종합 연습 문제를 풀며 예상한 동작과 실제 결과를 비교한다.

## 단원과 전체 코드

| 자료 | 실습에서 할 일 |
|---|---|
| [1주차 FPGA·Vivado](/archive/computer-engineering-lab-2/01-fpga-verilog/01-fpga) | 프로젝트부터 XDC, bitstream, 보드 검증까지 설명한다. |
| [2주차 Verilog와 시뮬레이션](/archive/computer-engineering-lab-2/01-fpga-verilog/02-verilog) | RTL과 TB를 읽고 연산 폭, 이벤트, 에지, 할당을 해석한다. |
| [3주차 AND·OR·NOT](/archive/computer-engineering-lab-2/02-gates/03-basic-gates) · [4주차 NAND·NOR·XOR](/archive/computer-engineering-lab-2/02-gates/04-derived-gates) · [5주차 드모르간·비교기](/archive/computer-engineering-lab-2/02-gates/05-demorgan) | 중간 신호와 최종 신호를 구별하고 두 구현을 비교한다. |
| [6주차 1비트 연산·코드 변환](/archive/computer-engineering-lab-2/03-combinational/06-code-converter) · [7주차 패리티·비교기](/archive/computer-engineering-lab-2/03-combinational/07-parity) · [8주차 7세그먼트](/archive/computer-engineering-lab-2/03-combinational/08-segment) | 출력별 카르노맵을 작성하고 비트 순서와 극성을 검사한다. |
| [9주차 디코더·MUX](/archive/computer-engineering-lab-2/03-combinational/09-decoder-mux) · [10주차 4비트 연산](/archive/computer-engineering-lab-2/03-combinational/10-arithmetic) | 선택, 자리올림, 빌림, BCD 보정을 코드와 파형에서 추적한다. |
| [11주차 래치·플립플롭](/archive/computer-engineering-lab-2/04-sequential/11-storage) · [12주차 카운터](/archive/computer-engineering-lab-2/04-sequential/12-counter) · [13주차 시프트·링·업다운](/archive/computer-engineering-lab-2/04-sequential/13-shift-register) | 활성 에지에 맞춰 상태를 추적하고 리셋·유지·순환을 검증한다. |
| [전체 코드 찾아보기](/archive/computer-engineering-lab-2/05-final/code-library) | 주차별 실습 노트에서 읽은 예제의 파일과 추가 실습 버전을 찾거나 ZIP으로 받는다. |
| [종합 연습 문제](/archive/computer-engineering-lab-2/05-final/mock-exam) · [실습 점검표](/archive/computer-engineering-lab-2/05-final/quick-review) | O/X, 주관식, 카르노맵, Verilog 빈칸을 먼저 풀고 해설로 확인한다. |

## 자료를 읽는 기준

- 주차 번호는 실습 자료의 파일명을 기준으로 한다. 같은 주제의 코드와 파형은 실습 이름으로 찾을 수 있다.
- 파일의 역할은 RTL(설계), TB(자극·검증), XDC(물리 핀·타이밍), Tcl·PowerShell(빌드·실행)이다. 코드 자료에는 제출본과 동작이 다른 작업본, 강의 예시를 재현한 코드를 함께 실었다.
- 주차별 실습 노트는 동작을 설명한 자리에서 RTL을, 검증 단계에서 테스트벤치를 보여 준다. 실행할 때 같은 실험의 RTL·TB를 골라 추가한다. 같은 모듈 이름의 여러 버전을 한 프로젝트에 함께 추가하면 중복 정의가 생긴다.
- 예상 파형의 표는 값을 읽는 시점을 기준으로 한다. 보드 검증에서는 같은 입력 조합을 DIP 스위치로 주거나 버튼을 한 번 눌러 LED·7세그먼트에서 비교한다.
