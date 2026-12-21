---
title: "전체 실습 코드 · RTL, 테스트벤치, 제약"
course: '컴퓨터공학실험2'
week: 'WEEK 20'
summary: "주차별 코드 전문을 열고 관련 실험의 파일을 내려받는다."
updatedAt: 2026-12-03
---


주차별 실습 노트에서는 동작 설명을 읽은 뒤 RTL과 테스트벤치를 바로 따라갈 수 있다. 이 자료실에서 같은 예제의 파일과 다른 실습 버전을 찾는다.

## 주차별 코드 전문

| 주차 | 주제 | 브라우저에서 읽기 | 전체 파일 |
|---|---|---|---|
| 1 | FPGA 핀 제약 | [코드 보기](./code/w01.html) | [ZIP](./code/week-01-code.zip) |
| 2 | Verilog·시뮬레이션 | [코드 보기](./code/w02.html) | [ZIP](./code/week-02-code.zip) |
| 3 | AND·OR·NOT | [코드 보기](./code/w03.html) | [ZIP](./code/week-03-code.zip) |
| 4 | NAND·NOR·XOR·AOI | [코드 보기](./code/w04.html) | [ZIP](./code/week-04-code.zip) |
| 5 | 드모르간·비교기 | [코드 보기](./code/w05.html) | [ZIP](./code/week-05-code.zip) |
| 6 | 1비트 연산·8421→2421 | [코드 보기](./code/w06.html) | [ZIP](./code/week-06-code.zip) |
| 7 | 패리티·2비트 비교기 | [코드 보기](./code/w07.html) | [ZIP](./code/week-07-code.zip) |
| 8 | 7세그먼트 | [코드 보기](./code/w08.html) | [ZIP](./code/week-08-code.zip) |
| 9 | 디코더·인코더·MUX·DEMUX | [코드 보기](./code/w09.html) | [ZIP](./code/week-09-code.zip) |
| 10 | 4비트 연산·BCD | [코드 보기](./code/w10.html) | [ZIP](./code/week-10-code.zip) |
| 11 | RS·D·JK 래치와 플립플롭 | [코드 보기](./code/w11.html) | [ZIP](./code/week-11-code.zip) |
| 12 | 2비트·8421·2421 계수기 | [코드 보기](./code/w12.html) | [ZIP](./code/week-12-code.zip) |
| 13 | 시프트·링·존슨·업다운 | [코드 보기](./code/w13.html) | [ZIP](./code/week-13-code.zip) |

코드 화면의 검색창에 파일 이름이나 `_tb.v`, `constraints`를 입력한다. 파일명을 눌러 전문을 펼치고 복사할 수 있다. 코드가 동일하면 화면에서 한 번 펼치도록 표시하고, 파일 경로는 모두 제공한다. ZIP에는 경로별 파일이 들어 있다.

| ZIP 안의 폴더 | 설명 |
|---|---|
| `lecture/` | 강의 예시·조건을 재현하거나 교차 검증하려고 작성한 예제 |
| `original/` | 해당 주차 실습 폴더의 RTL, TB, XDC와 작성한 실행 스크립트 |
| `submission/` | 제출 ZIP 안에서 확인한 소스 파일 |
| `project/` | Vivado 작업 폴더에서 확인한 코드와 제약 |
| `workcheck/` | 결과 확인에 사용한 비교 구현, 별도 검증 코드와 제약 |

강의 PDF와 보고서의 파일명에 붙은 개인정보, 설치·라이선스 파일, 자동 생성 넷리스트·시뮬레이션 로그는 코드 자료에 포함하지 않았다. 6주차 등 빌드 스크립트의 개인 폴더 경로는 상대경로로 정리했다. 일부 작업 스크립트의 설치 경로·프로젝트 이름·출력 경로는 환경에 따라 수정한다. 제출본과 작업본은 모듈명·포트가 겹치거나 다를 수 있으니 한 실험씩 짝지어 추가한다.

## 실행할 파일 고르기

| 실험 | 함께 쓰는 소스 | Simulation Top |
|---|---|---|
| 2주차 NOT / BUF | `inv.v + inv_tb.v` / `buf.v + buf_tb.v` | `inv_tb` / `tb_my_buf` |
| 3주차 AND·OR 직접형 비교 | `lecture_and_or.v + lecture_and_or_tb.v` | `lecture_and_or_tb` |
| 4주차 NAND·NOR 연쇄 비교 | `lecture_gates.v + lecture_gates_tb.v` | `lecture_gates_tb` |
| 6주차 NAND/NOR 8421→2421 | `실습파일/rtl/bcd2421_nand.v`, `bcd2421_nor.v` 및 `checks/bcd2421_tb.v` | `bcd2421_tb` |
| 8주차 HEX 전수검사 | `실습파일/rtl/segment7.v`와 `checks/verify.v` | `verify` |
| 9주차 NAND 디코더 | `project/week9/rtl/decoder2to4_nand.v`와 `sim/decoder2to4_nand_tb.v` | `decoder2to4_nand_tb` |
| 10주차 연산 전수검사 | `실습파일/rtl`의 5개 모듈과 `lecture/arithmetic_check_tb.v` | `arithmetic_check_tb` |
| 11주차 NOR/NAND 래치 | 같은 실습 폴더의 `sr_latch_nor.v + sr_latch_nor_tb.v` 또는 NAND 쌍 | `sr_latch_nor_tb` / `sr_latch_nand_tb` |
| 12주차 카운터 순환 검산 | 최신 `실습파일`의 `counter2.v`, `decade8421.v`, `decade2421.v`, `lecture/counter_check_tb.v` | `counter_check_tb` |
| 13주차 세 가지 실습과 존슨 확인 | `lecture/shift_counters.v + shift_counters_tb.v` | `shift_counters_tb` |

예를 들어 13주차 ZIP의 `lecture`에서 다음 세 명령을 실행한다.

```text
xvlog shift_counters.v shift_counters_tb.v
xelab shift_counters_tb -s shift_sim
xsim shift_sim -runall
```

보드에 올릴 때 13주차는 `shift_counters.v`, `lab13_board.v`, `segment7.v`를 Design Sources로 추가하고 `lab13_board`를 Design Top으로 고른다. `lab13_board.xdc`를 Constraints에 넣고 [1주차의 빌드 흐름](/archive/computer-engineering-lab-2/01-fpga-verilog/01-fpga)을 따르면 된다. 13주차 RTL과 보드 래퍼는 강의 실습 요구를 기준으로 재현한 학습 예제다.

## 강의자료와 확인 범위

| 확인한 PDF와 쪽수 | 코드와 실습 항목 |
|---|---|
| 1주차 FPGA · 26쪽 | 설치, RTL에서 비트스트림까지, Starter Kit III의 핀 |
| 2주차 Verilog · 46쪽 | p.4~15 모듈·자료형·연산·타이밍, p.16~31 프로젝트, p.32~45 NOT·TB·시뮬레이션, p.46 BUF |
| 3주차 AND-OR-NOT · 38쪽 | p.9~30 NOT 보드 실습·XDC, p.31~38 3·4입력 AND·OR |
| 4주차 NAND-NOR-XOR · 17쪽 | p.6~13 NAND/NOR 3·4입력, p.14~17 XOR·AOI |
| 5주차 드모르간 · 14쪽 | p.6~8 두 법칙, p.9~12 부울 함수 두 쌍, p.13~14 비교기 |
| 6주차 논리 및 연산 · 10쪽 | 반·전가산/감산, 8421→2421 K-map과 NAND·NOR |
| 7주차 패리티·비교기 · 11쪽 | 패리티 생성·조사, 2비트 비교. 홀수 패리티 실습 코드 포함 |
| 8주차 7-Segment · 6쪽 | 0~F 진리표, A~G와 DP, 자리 선택, 보드 검증 |
| 9주차 Decoder/MUX · 10쪽 | AND·NAND 디코더, 4→2 인코더, BCD 디코더, MUX·DEMUX |
| 10주차 MSI 연산 · 8쪽 | 4비트 가산·감산, BCD 보정 |
| 11주차 Flip-Flop · 13쪽 | RS와 D 래치, RS·D·JK FF, 게이트 구현과 상태·파형 |
| 12주차 Counter · 10쪽 | 상태표·상태도, 2비트, 8421·2421 계수기 |
| 13주차 Shift Register · 10쪽 | 시프트, 링/존슨, 동기·리플, 4비트 업다운 |

예제의 입력과 출력만 보고 회로를 직접 구현한 뒤, 테스트벤치로 두 구현의 파형을 비교해 보자. 수업에서 코드를 활용할 때는 해당 강의의 제출 및 공유 규정을 확인한다.
