---
title: "디지털 회로 설계 공식과 FPGA 실습 점검표"
course: "컴퓨터공학실험2"
week: "NOTE 01"
summary: "입력 규격부터 출력 관측 시점까지 설계와 검증 순서를 정리한다."
updatedAt: 2026-12-22
---

처음에는 오른쪽 열을 가리고 각 코드의 출력 폭과 동작을 말해 본다. 식을 기억해도 조건이 빠지면 아래 점검표에서 해당 회로로 돌아간다.

## 코드를 읽는 순서

1. 포트 방향·폭·MSB를 표시한다. 대소문자와 실제 RTL Top을 확인한다.
2. `assign`이면 조합식, `always @*`는 모든 경로에서 대입하는지, `always @(posedge clk)`는 에지·리셋의 우선순위를 본다.
3. TB에서 첫 입력, 시간 단위, 다음 자극, 관측 시점, 종료 시점을 표시한다. 에지 직전값과 NBA 이후를 구분한다.
4. XDC에서 `PACKAGE_PIN`·`IOSTANDARD`·벡터 중괄호·클록 `create_clock`을 읽는다. RTL과 보드의 비트 순서·활성 레벨을 맞춘다.

| 자주 쓰는 패턴 | 확인할 조건 |
|---|---|
| `~(&v)` / `~(\|v)` / `^v` | 직접 NAND, 직접 NOR, XOR 패리티 |
| `{cout,sum}=…` | 넓어진 결과를 받는 순서와 폭 |
| `^{data,p}` / `~^{data,p}` | 짝수 / 홀수 검사기의 1=오류 |
| `sel ? d1 : d0` | `sel=1`일 때 앞 항 |
| `K \| (S[3] & (S[2]\|S[1]))` | BCD가 10 이상이면 `0110`을 추가 |
| `q <= d` | 활성 에지에서 읽고 나중에 갱신 |
| `q <= {din,q[3:1]}` | 우측 이동, MSB로 새 입력 |
| `q <= {q[0],q[3:1]}` | 우측 링, 원핫 초기값 |
| `next_state[Q]` | 배열 범위와 유효하지 않은 Q의 우선 처리 |

## 카르노맵 풀이

진리표에서 바꿀 출력 하나를 고른다. 변수 순서에 따라 10진 minterm을 이진수로 바꾼다. 축 순서 `00,01,11,10`을 쓴다. SOP는 1 묶음, POS는 0 묶음이다. 가장자리도 붙어 있다. 묶음에서 값이 바뀐 변수는 제거하고, 필수 셀이 모두 덮였는지 검사한다. 완성한 식은 유효 입력 전부를 돌리는 TB로 확인한다.

8421에서 2421로 변환하는 상위 비트 식을 구한다. 다음은 JK의 네 전이에 필요한 입력을 적고, 1101101에서 Mealy와 Moore의 출력을 언제 읽을지 표시한다.

## 오류에서 원인으로 돌아가기

- 시뮬레이션만 맞으면 [핀과 활성 레벨](/archive/computer-engineering-lab-2/01-fpga-verilog/01-fpga), 첫 클록부터 X가 보이면 [초기화 순서](/archive/computer-engineering-lab-2/01-fpga-verilog/testbench)를 본다.
- 15까지 맞고 16에서 틀리면 [첫 캐리를 포함한 보정](/archive/computer-engineering-lab-2/03-combinational/10-arithmetic), 1101 두 번째 검출만 놓치면 [검출 직후 상태](/archive/computer-engineering-lab-2/fsm/detector-design)를 본다.

## 75분 종합 연습

[개념 판단](/archive/computer-engineering-lab-2/05-final/mock-exam) 15분, [코드 완성](/archive/computer-engineering-lab-2/05-final/verilog-practice) 15분, [회로 설계](/archive/computer-engineering-lab-2/05-final/design-practice) 35분을 배정한다. 남은 10분 동안 비트 폭, 변수 순서, 클록 에지와 미사용 상태를 검산한다. 실행 결과가 다르면 [실습 자료실](/archive/computer-engineering-lab-2/05-final/code-library)에서 해당 버전의 RTL과 TB를 함께 찾는다.
