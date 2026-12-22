---
title: "시프트 레지스터·링·존슨 계수기와 업다운 제어"
course: "컴퓨터공학실험2"
week: "NOTE 04"
summary: "13주차 · 오른쪽 시프트에서 비는 자리에 무엇을 넣느냐에 따라 순환 길이가 어떻게 달라지는지 비교한다."
updatedAt: 2026-12-22
---

## 시프트와 되먹임

4비트 레지스터 `Q[3:0]`를 오른쪽으로 한 칸 이동하면 `Q[3:1]`이 다음 상태의 하위 세 비트가 된다. 새 최상위 비트에 외부 입력, 이전 `Q[0]`, 이전 `Q[0]`의 반전 중 무엇을 연결하느냐에 따라 회로의 동작이 달라진다.

| 기능 | 초기값 | 다음 상태 RTL |
|---|---|---|
| 직렬 입력 시프트 | 0000 | `Q <= {serial_in,Q[3:1]};` |
| 원핫 링 | 1000 | `Q <= {Q[0],Q[3:1]};` |
| 존슨 | 0000 | `Q <= {~Q[0],Q[3:1]};` |

### 한 비트씩 이동하는 RTL

`shift4`의 `serial_out`은 마지막 단계 `q[0]`의 현재값이다. `step=1`인 상승 에지에서만 네 비트가 이동한다.

```verilog
`timescale 1ns/1ps
module shift4(input wire clk, reset, step, serial_in,
              output reg [3:0] q, output wire serial_out);
    assign serial_out = q[0];
    always @(posedge clk) begin
        if (reset)
            q <= 4'b0000;
        else if (step)
            q <= {serial_in,q[3:1]};
    end
endmodule
```

상승 에지 직전에 `q=1010`, `serial_in=1`, `step=1`이고 리셋이 꺼져 있다고 하자. 기존 `q[3:1]`은 `101`이므로 새 입력 `1`을 왼쪽에 붙인 `1101`이 다음 상태다. 해당 상승 에지에서 갱신이 끝나면 TB에서 `q=1101`을 읽는다.

### 마지막 비트를 되먹이는 RTL

`ring4`와 `johnson4`는 입력을 외부에서 받지 않고 `q[0]`을 되돌린다. 초기값과 새 MSB를 만드는 식을 비교한다.

```verilog
module ring4(input wire clk, reset, step, output reg [3:0] q);
    always @(posedge clk) begin
        if (reset)
            q <= 4'b1000;
        else if (step)
            q <= {q[0],q[3:1]};
    end
endmodule

module johnson4(input wire clk, reset, step, output reg [3:0] q);
    always @(posedge clk) begin
        if (reset)
            q <= 4'b0000;
        else if (step)
            q <= {~q[0],q[3:1]};
    end
endmodule
```

직접 되먹이면 링, 반전해 되먹이면 존슨 계수기다. `0000`을 일반 링에 넣으면 영원히 0이다. 존슨은 `0000→1000→1100→1110→1111→0111→0011→0001→0000`이다. 4비트 링은 원핫 초기화 시 4클록, 존슨은 이 초기 상태에서 8클록이다.

| 에지 번호 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| 입력 | 1 | 0 | 1 | 1 | 0 | 0 | 0 |
| 시프트 Q | 1000 | 0100 | 1010 | 1101 | 0110 | 0011 | 0001 |
| 링 Q | 0100 | 0010 | 0001 | 1000 | 0100 | 0010 | 0001 |

![시프트·링·존슨 카운터의 되먹임 구조와 클록 에지별 상태 전이](./figures/shift-ring-johnson.html)

## 업다운과 클록

`up=1`이면 `Q<=Q+4'd1`, `up=0`이면 `Q<=Q-4'd1`이다. 4비트에 저장하므로 15→0, 0→15로 순환한다. 예제의 7세그먼트는 0~F를 표시한다. 0000에서 7회 증가하면 1~7, 7회 감소하면 F,E,d,C,b,A,9가 나온다. 방향을 바꾸면 다음 에지에 현재값에서 반대 방향으로 한 번 센다.

아래 모듈의 대입 폭은 4비트다. 감소 중 0을 지나면 1111로, 증가 중 15를 지나면 0000으로 돌아온다.

```verilog
module updown4(input wire clk, reset, step, up, output reg [3:0] q);
    always @(posedge clk) begin
        if (reset)
            q <= 4'b0000;
        else if (step)
            q <= up ? q + 4'd1 : q - 4'd1;
    end
endmodule
```

동기식은 FF에 공통 클록을 쓴다. 최하위 비트는 매 클록 토글하고, 위의 비트는 증가 때 하위 비트가 모두 1, 감소 때 모두 0이면 토글한다. 리플식은 앞 단계 출력이 다음 단계 클록이다. 상승 에지 토글 FF에서 증가 방향을 만들려면 앞 단계 `Q`의 하강을 다음 단계의 활성 에지로 사용한다. `0111→1000`으로 갈 때 회로가 안정되기 전에 `0110,0100,0000` 등이 잠시 나타날 수 있다.

## 실행 및 보드 검증

`shift_counters_tb`는 초기화 후 네 회로를 함께 검사한다. `32'h84AD6310`을 왼쪽부터 네 비트씩 잘라 읽으면 여덟 에지의 시프트 기대값이다.

```verilog
// 32'h84AD6310을 에지 순서로 나눈 기대값
{shift_expected[0], shift_expected[1],
 shift_expected[2], shift_expected[3],
 shift_expected[4], shift_expected[5],
 shift_expected[6], shift_expected[7]} = 32'h84AD6310;
```

## FPGA에서 STEP을 한 클록 펄스로 바꾸기

`lab13_board`가 STEP을 동기화하고 안정된 버튼 신호의 상승에서 `pulse`를 만든다. `MODE`가 LED에 연결할 회로를 선택하고 `segment7`이 그 4비트 값을 표시한다. 보드에서는 MODE=0 시프트, 1 링, 2 업다운, 3 존슨이다. 처음에는 RESET을 올리고 STEP을 누른 뒤 RESET을 내린다. 비교할 모드를 먼저 정하고 입력 안정 후 STEP을 누른다. 각 코어는 같은 STEP을 받아 진행한다.

보드 RTL의 `input_meta`와 `input_sync`는 스위치 입력을 연속한 두 클록에서 받는다. Design Sources에는 앞서 읽은 네 코어와 [8주차 `segment7`](/archive/computer-engineering-lab-2/03-combinational/08-segment)도 함께 둔다.

```verilog
// 동기화와 안정 시간 판정을 거친 뒤의 에지 검출 원리
always @(posedge SYS_CLK)
    prior <= stable;
assign pulse = stable & ~prior;
```

stable이 처음 1이 된 직후 prior는 0이다. 그 한 주기만 pulse가 1이다. 다음 상승 에지에서 각 코어가 한 번 진행하고 prior가 1로 갱신되면 pulse는 다시 내려간다.

### 보드 핀과 클록 제약

STEP은 가운데 버튼 G21, 시스템 클록은 R4에 연결한다. XDC의 클록 주기는 10 ns다. 100 MHz에서 한 클록 동안만 높은 pulse를 육안으로 볼 수 없으므로 한 번 누를 때 상태가 한 단계씩만 이동하는지 센다.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w13.html)

<details>
<summary>확인 문제 · 1000에서 시작한 링의 다음 네 상태는?</summary>

0100 → 0010 → 0001 → 1000이다. 마지막 비트를 그대로 되먹이면 1의 개수가 변하지 않는다. 일반 링을 0000에서 시작하면 1을 만들 경로가 없다. 존슨은 마지막 비트를 반전해 넣어 0000에서도 1000으로 진행한다.

</details>

관련 원리 · [레지스터와 시프트 레지스터](/archive/digital-logic/05-flip-flops/registers), [링 · 존슨 · 그레이 카운터](/archive/digital-logic/06-counters/shift-counters)
