---
title: "1~14주차 실습 자료실 · RTL·테스트벤치·XDC"
course: "컴퓨터공학실험2"
week: "NOTE 05"
summary: "주차별 코드를 열람하거나 ZIP으로 받고, 설계와 시뮬레이션에 필요한 파일을 구분한다."
updatedAt: 2026-12-22
---

파일명이 같아도 실습 버전마다 포트가 다를 수 있다. 한 번에 한 주차의 한 버전만 선택한다. 1주차 자료는 핀 제약이며 2주차 인버터와 연결한다. 주제 링크를 열어 파일을 검색한 뒤 이름을 누르면 전문이 열린다.

## 주차별 코드 전문

| 주차 | 주제 | 시뮬레이션 최상위 예 | 다운로드 |
|---:|---|---|---|
| 1 | [FPGA와 핀 제약](./code/w01.html) | XDC 확인 | [ZIP](./code/week-01-code.zip) |
| 2 | [Verilog 모듈](./code/w02.html) | inv_tb · tb_my_buf | [ZIP](./code/week-02-code.zip) |
| 3 | [AND·OR·NOT](./code/w03.html) | lecture_and_or_tb | [ZIP](./code/week-03-code.zip) |
| 4 | [NAND·NOR·XOR](./code/w04.html) | lecture_gates_tb | [ZIP](./code/week-04-code.zip) |
| 5 | [드모르간 법칙](./code/w05.html) | tb_demorgan1 | [ZIP](./code/week-05-code.zip) |
| 6 | [가감산과 2421 변환](./code/w06.html) | bcd2421_tb | [ZIP](./code/week-06-code.zip) |
| 7 | [패리티와 비교기](./code/w07.html) | comparator2_tb · parity_checker_tb | [ZIP](./code/week-07-code.zip) |
| 8 | [7세그먼트](./code/w08.html) | segment7_tb | [ZIP](./code/week-08-code.zip) |
| 9 | [디코더와 MUX](./code/w09.html) | mux4to1_tb | [ZIP](./code/week-09-code.zip) |
| 10 | [4비트·BCD 가산기](./code/w10.html) | arithmetic_check_tb | [ZIP](./code/week-10-code.zip) |
| 11 | [래치와 FF](./code/w11.html) | d_ff_tb | [ZIP](./code/week-11-code.zip) |
| 12 | [세 종류의 계수기](./code/w12.html) | counter_check_tb | [ZIP](./code/week-12-code.zip) |
| 13 | [시프트와 링](./code/w13.html) | shift_counters_tb | [ZIP](./code/week-13-code.zip) |
| 14 | [1101 검출기](./code/w14.html) | mealy_1101_tb · compare_tb | [ZIP](./code/week-14-code.zip) |

## 실행할 파일 고르기

- 2주차 인버터는 `inv.v`와 `inv_tb.v`, 버퍼는 `buf.v`와 `buf_tb.v`를 짝짓는다. 인버터 자극의 초기화 순서는 [시간 지연 예제](/archive/computer-engineering-lab-2/01-fpga-verilog/testbench)를 참고한다.
- 6주차 `bcd2421_tb`는 NAND·NOR 버전이 모두 필요하다. 7주차는 검사기와 비교기를 각각 같은 이름의 TB와 연결한다.
- 10주차는 `project/week10/rtl`의 `full_adder`, `full_subtractor`, `adder4`, `subtractor4`, `bcd_adder` 다섯 모듈과 `lecture/arithmetic_check_tb.v`를 함께 컴파일한다.
- 12주차는 `workcheck/week12-build/array_version`의 `counter2`, `decade8421`, `decade2421`에 `lecture/counter_check_tb.v`를 추가한다.
- 13주차는 `lecture` 폴더에서 아래와 같이 실행한다. 보드에서는 `shift_counters.v`, `lab13_board.v`, `segment7.v`와 `lab13_board.xdc`가 필요하다.

```text
xvlog shift_counters.v shift_counters_tb.v
xelab shift_counters_tb -s shift_sim
xsim shift_sim -runall
```

## 14주차 검출기 실행

제출 파형을 재현할 때는 `submission`의 Mealy 모듈과 TB만 선택한다. 두 모델을 비교할 때는 ZIP 루트에서 아래 명령을 사용한다. `checks/compare_tb.sv`는 해설을 위해 추가한 검사 코드다.

```text
iverilog -g2012 -s compare_tb -o compare.vvp submission/mealy_1101.v original/moore_1101.v checks/compare_tb.sv
vvp compare.vvp
```

보드용 최상위는 `original/FPGA/week14_board.v`다. 보드 래퍼에 포함된 FPGA 전용 클록 자원은 Vivado 환경에서 사용한다.

## 강의자료와 확인 범위

`original`은 실습 작업본, `submission`은 제출본, `project`는 Vivado 프로젝트, `lecture`는 강의 내용을 재현한 예제, `workcheck`와 `checks`는 비교·검증용이다. 공개용 실행 스크립트는 설치·작업 경로를 조정했다. PowerShell에서 해당 스크립트를 쓸 때는 `VIVADO_BIN` 환경 변수를 Vivado의 bin 폴더로 지정한다. 프로젝트를 여는 Tcl에는 별도로 만든 프로젝트가 필요하다. 13주차 코드는 재현 예제다. 시뮬레이션 통과 여부와 실제 보드 검증은 구분한다.
