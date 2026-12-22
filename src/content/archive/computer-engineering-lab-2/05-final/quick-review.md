---
title: "디지털 회로 설계 공식과 FPGA 실습 점검표"
course: "컴퓨터공학실험2"
week: "NOTE 01"
summary: "입력 규격부터 출력 관측 시점까지 설계와 검증 순서를 정리한다."
updatedAt: 2026-12-22
---

## 코드를 읽는 순서

1. 포트 방향·폭·MSB를 표시한다. 대소문자와 실제 RTL Top을 확인한다.
2. `assign`이면 조합식, `always @*`는 모든 경로에서 대입하는지, `always @(posedge clk)`는 에지·리셋의 우선순위를 본다.
3. TB에서 첫 입력, 시간 단위, 다음 자극, 관측 시점, 종료 시점을 표시한다. 에지 직전값과 NBA 이후를 구분한다.
4. XDC에서 `PACKAGE_PIN`·`IOSTANDARD`·벡터 중괄호·클록 `create_clock`을 읽는다. RTL과 보드의 비트 순서·활성 레벨을 맞춘다.

### Verilog 코드별 확인 사항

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

진리표에서 간소화할 출력 한 개를 고른다. 행과 열의 변수 순서를 정하고 `00, 01, 11, 10` 순으로 칸을 채운다. SOP는 1을, POS는 0을 묶는다. 첫 행과 마지막 행, 첫 열과 마지막 열도 서로 이웃한다. 묶음 안에서 값이 바뀌는 변수는 제거한다. 완성한 식은 모든 유효 입력에서 원래 진리표와 대조한다.

## 회로별 복습 문제

- [8421 → 2421 변환기](/archive/computer-engineering-lab-2/03-combinational/06-code-converter) · 입력 10~15를 무관항으로 두고 최상위 출력 `y[3]`의 SOP와 POS를 각각 구한다.
- [JK 플립플롭](/archive/computer-engineering-lab-2/04-sequential/ff-tables) · 0→0, 0→1, 1→0, 1→1을 만드는 J와 K의 값을 여기표에 적는다.
- [중첩형 1101 검출기](/archive/computer-engineering-lab-2/fsm/14-sequence-detector) · 입력 `1101101`에서 두 검출 위치를 찾고, 각 상승 에지 직전과 갱신 후의 Mealy·Moore 출력을 비교한다.

## 오류에서 원인으로 돌아가기

| 증상 | 확인할 내용 |
|---|---|
| 시뮬레이션과 보드의 출력이 다르다. | [XDC 핀 배정과 활성 레벨](/archive/computer-engineering-lab-2/01-fpga-verilog/01-fpga) |
| 첫 클록부터 신호가 X로 남는다. | [초깃값과 테스트벤치 실행 순서](/archive/computer-engineering-lab-2/01-fpga-verilog/testbench) |
| BCD 가산기에서 원합 15는 맞지만 16은 틀린다. | [첫 가산기의 캐리를 포함한 보정 조건](/archive/computer-engineering-lab-2/03-combinational/10-arithmetic) |
| `1101101`에서 두 번째 `1101`을 놓친다. | [첫 검출 직후의 상태 전이](/archive/computer-engineering-lab-2/fsm/detector-design) |

## 75분 종합 연습

[개념 판단](/archive/computer-engineering-lab-2/05-final/mock-exam) 15분, [코드 완성](/archive/computer-engineering-lab-2/05-final/verilog-practice) 15분, [회로 설계](/archive/computer-engineering-lab-2/05-final/design-practice) 35분을 배정한다. 남은 10분 동안 비트 폭, 변수 순서, 클록 에지와 미사용 상태를 검산한다. 실행 결과가 다르면 [실습 자료실](/archive/computer-engineering-lab-2/05-final/code-library)에서 해당 버전의 RTL과 TB를 함께 찾는다.
