---
title: "시프트 레지스터·링·업다운 카운터"
course: '컴퓨터공학실험2'
week: 'WEEK 13'
summary: "비트 이동 방향, 되먹임, 동기·리플 클록과 경계값을 직접 읽는다."
updatedAt: 2026-12-04
---


## 시프트와 되먹임

`Q[3:0]={L1,L2,L3,L4}`로 놓고 오른쪽으로 한 칸 움직인다고 하자. 새 비트는 L1에 들어가며 L4가 직렬 출력이다. 재현 코드에서 같은 활성 에지의 각 FF는 이동 전 단계의 값을 사용한다.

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

강의 링 계수기의 본문은 직접 되먹임을 설명한다. 그림의 출력 단자에 그려진 반전 버블대로 연결하면 존슨 계수기가 된다. `0000`을 일반 링에 넣으면 영원히 0이다. 존슨은 `0000→1000→1100→1110→1111→0111→0011→0001→0000`이다. 4비트 링은 원핫 초기화 시 4클록, 존슨은 이 초기 상태에서 8클록이다.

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

TB는 reset이 걸린 에지를 한 번 준 뒤 입력·방향을 에지 사이에서 변경하고 위 표를 확인한다. 링에서 1개의 비트만 남는지, 업다운에서 랩어라운드와 방향 전환이 맞는지 본다. 아래 `shift_counters_tb`는 상태표를 배열에 담아 네 회로를 같은 클록에서 검사한다. `32'h84AD6310`의 왼쪽부터 4비트씩 풀면 연속한 여덟 에지의 시프트 기대값이다.

```verilog
`timescale 1ns/1ps
module shift_counters_tb;
    reg clk=0, reset=1, step=0, serial_in=0, up=1;
    wire [3:0] shifted, ring, johnson, count;
    wire serial_out;
    integer i;
    reg [6:0] input_bits = 7'b1011000;
    reg [3:0] shift_expected [0:7];
    reg [3:0] ring_expected [0:7];
    reg [3:0] johnson_expected [0:7];

    always #5 clk=~clk;
    shift4 s(clk,reset,step,serial_in,shifted,serial_out);
    ring4 r(clk,reset,step,ring);
    johnson4 j(clk,reset,step,johnson);
    updown4 c(clk,reset,step,up,count);

    initial begin
        {shift_expected[0],shift_expected[1],shift_expected[2],shift_expected[3],
         shift_expected[4],shift_expected[5],shift_expected[6],shift_expected[7]} =
         32'h84AD6310;
        {ring_expected[0],ring_expected[1],ring_expected[2],ring_expected[3],
         ring_expected[4],ring_expected[5],ring_expected[6],ring_expected[7]} =
         32'h42184218;
        {johnson_expected[0],johnson_expected[1],johnson_expected[2],johnson_expected[3],
         johnson_expected[4],johnson_expected[5],johnson_expected[6],johnson_expected[7]} =
         32'h8CEF7310;
        @(posedge clk); #1;
        if ({shifted,ring,johnson,count} !== 16'h0800)
            $fatal(1,"reset");
        for (i=0; i<8; i=i+1) begin
            @(negedge clk);
            reset=0; step=1; serial_in= i<7 ? input_bits[6-i] : 1'b0;
            @(posedge clk); #1;
            if (shifted !== shift_expected[i] || ring !== ring_expected[i] ||
                johnson !== johnson_expected[i] || count !== (i[3:0]+4'd1) ||
                serial_out !== shifted[0])
                $fatal(1,"sequence i=%0d", i);
        end
        @(negedge clk); step=0; up=0;
        @(posedge clk); #1;
        if ({shifted,ring,johnson,count} !== 16'h0808)
            $fatal(1,"hold");
        @(negedge clk); reset=1;
        @(posedge clk); #1;
        @(negedge clk); reset=0; step=1;
        @(posedge clk); #1;
        if (count !== 4'hf) $fatal(1,"down wraps");
        @(negedge clk); up=1;
        @(posedge clk); #1;
        if (count !== 4'h0) $fatal(1,"up wraps");
        $display("PASS shift_counters_tb");
        $finish;
    end
endmodule
```

## FPGA에서 STEP을 한 클록 펄스로 바꾸기

`lab13_board`가 STEP을 동기화하고 안정된 버튼 신호의 상승에서 `pulse`를 만든다. `MODE`가 LED에 연결할 회로를 선택하고 `segment7`이 그 4비트 값을 표시한다. 보드에서는 MODE=0 시프트, 1 링, 2 업다운, 3 존슨이다. 처음에는 RESET을 올리고 STEP을 누른 뒤 RESET을 내린다. 비교할 모드를 먼저 정하고 입력 안정 후 STEP을 누른다. 각 코어는 같은 STEP을 받아 진행한다.

보드 RTL의 `input_meta`와 `input_sync`는 스위치 입력을 연속한 두 클록에서 받는다. Design Sources에는 앞서 읽은 네 코어와 [8주차 `segment7`](/archive/computer-engineering-lab-2/03-combinational/08-segment)도 함께 둔다.

```verilog
module lab13_board #(
    parameter integer STABLE_CYCLES = 1000000
) (
    input wire SYS_CLK, STEP, RESET, IN, UP,
    input wire [1:0] MODE,
    output wire [3:0] LED,
    output wire A, B, C, D, E, F, G, dp,
    output wire [7:0] digit
);
    localparam integer WIDTH = STABLE_CYCLES > 1 ? $clog2(STABLE_CYCLES) : 1;
    (* ASYNC_REG = "TRUE" *) reg [4:0] input_meta = 0, input_sync = 0;
    (* ASYNC_REG = "TRUE" *) reg [1:0] step_sync = 0;
    reg [WIDTH-1:0] count = 0;
    reg stable = 0, prior = 0;
    wire pulse = stable & ~prior;
    wire [1:0] mode = input_sync[4:3];
    wire reset = input_sync[2] & pulse;
    wire serial_in = input_sync[1];
    wire up = input_sync[0];
    wire [3:0] shifted, ring, johnson, counter;

    always @(posedge SYS_CLK) begin
        step_sync <= {step_sync[0],STEP};
        input_meta <= {MODE,RESET,IN,UP};
        input_sync <= input_meta;
        prior <= stable;
        if (step_sync[1] == stable) begin
            count <= 0;
        end else if (count == STABLE_CYCLES-1) begin
            stable <= step_sync[1];
            count <= 0;
        end else begin
            count <= count + 1'b1;
        end
    end

    shift4 s(.clk(SYS_CLK),.reset(reset),.step(pulse),.serial_in(serial_in),
             .q(shifted),.serial_out());
    ring4 r(SYS_CLK,reset,pulse,ring);
    johnson4 j(SYS_CLK,reset,pulse,johnson);
    updown4 c(SYS_CLK,reset,pulse,up,counter);
    assign LED = mode[1] ? (mode[0] ? johnson : counter)
                         : (mode[0] ? ring : shifted);
    segment7 disp(.sw(LED),.A(A),.B(B),.C(C),.D(D),.E(E),.F(F),.G(G),
                  .dp(dp),.digit(digit));
endmodule
```

버튼을 오래 눌러 `stable`이 처음 1이 된 클록 직후에도 `prior`에는 직전 값인 0이 남는다. 따라서 `stable & ~prior`가 1이 된다. 다음 `SYS_CLK` 상승에서 각 코어가 그 1을 읽어 한 번 동작하고, 이어 `prior`도 1이 되어 `pulse`가 다시 0으로 내려간다.

### 보드 핀과 클록 제약

STEP은 가운데 버튼 G21, 시스템 클록은 R4다. 뒤쪽 행은 LED·7세그먼트를 각 포트에 연결한다.

```tcl
set_property -dict {PACKAGE_PIN R4 IOSTANDARD LVCMOS33} [get_ports {SYS_CLK}]
create_clock -name board_clk -period 10.000 [get_ports {SYS_CLK}]
set_property -dict {PACKAGE_PIN G21 IOSTANDARD LVCMOS33} [get_ports {STEP}]
set_property -dict {PACKAGE_PIN J4 IOSTANDARD LVCMOS33} [get_ports {RESET}]
set_property -dict {PACKAGE_PIN L3 IOSTANDARD LVCMOS33} [get_ports {IN}]
set_property -dict {PACKAGE_PIN K3 IOSTANDARD LVCMOS33} [get_ports {UP}]
set_property -dict {PACKAGE_PIN M2 IOSTANDARD LVCMOS33} [get_ports {MODE[0]}]
set_property -dict {PACKAGE_PIN K6 IOSTANDARD LVCMOS33} [get_ports {MODE[1]}]
set_property -dict {PACKAGE_PIN F15 IOSTANDARD LVCMOS33} [get_ports {LED[0]}]
set_property -dict {PACKAGE_PIN F13 IOSTANDARD LVCMOS33} [get_ports {LED[1]}]
set_property -dict {PACKAGE_PIN F14 IOSTANDARD LVCMOS33} [get_ports {LED[2]}]
set_property -dict {PACKAGE_PIN F16 IOSTANDARD LVCMOS33} [get_ports {LED[3]}]
set_property -dict {PACKAGE_PIN D20 IOSTANDARD LVCMOS33} [get_ports {A}]
set_property -dict {PACKAGE_PIN C20 IOSTANDARD LVCMOS33} [get_ports {B}]
set_property -dict {PACKAGE_PIN C22 IOSTANDARD LVCMOS33} [get_ports {C}]
set_property -dict {PACKAGE_PIN B22 IOSTANDARD LVCMOS33} [get_ports {D}]
set_property -dict {PACKAGE_PIN B21 IOSTANDARD LVCMOS33} [get_ports {E}]
set_property -dict {PACKAGE_PIN A21 IOSTANDARD LVCMOS33} [get_ports {F}]
set_property -dict {PACKAGE_PIN E22 IOSTANDARD LVCMOS33} [get_ports {G}]
set_property -dict {PACKAGE_PIN D22 IOSTANDARD LVCMOS33} [get_ports {dp}]
set_property -dict {PACKAGE_PIN E14 IOSTANDARD LVCMOS33} [get_ports {digit[0]}]
set_property -dict {PACKAGE_PIN E16 IOSTANDARD LVCMOS33} [get_ports {digit[1]}]
set_property -dict {PACKAGE_PIN D16 IOSTANDARD LVCMOS33} [get_ports {digit[2]}]
set_property -dict {PACKAGE_PIN D14 IOSTANDARD LVCMOS33} [get_ports {digit[3]}]
set_property -dict {PACKAGE_PIN AB11 IOSTANDARD LVCMOS33} [get_ports {digit[4]}]
set_property -dict {PACKAGE_PIN AB12 IOSTANDARD LVCMOS33} [get_ports {digit[5]}]
set_property -dict {PACKAGE_PIN AA9 IOSTANDARD LVCMOS33} [get_ports {digit[6]}]
set_property -dict {PACKAGE_PIN AB10 IOSTANDARD LVCMOS33} [get_ports {digit[7]}]
```

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w13.html)
