---
title: "RS·D·JK · 래치와 플립플롭"
course: '컴퓨터공학실험2'
week: 'WEEK 11'
summary: "게이트 피드백, 활성 구간·에지, 금지 상태와 FPGA 래퍼를 읽는다."
updatedAt: 2026-12-03
---


## 어떤 순간에 저장되는가

| 실습 | 입력 | 업데이트 |
|---|---|---|
| RS 래치 | S,R,E | E=1에서 입력에 반응, E=0은 유지 |
| RS FF | S,R,CLK | 코드가 지정한 활성 에지에만 반응 |
| D 래치 | D,E | E=1이면 Q가 D를 따르고 E=0이면 유지 |
| D FF | D,CLK | 활성 에지에서 D를 읽고 유지 |
| JK FF | J,K,CLK | 활성 에지에 00 유지, 01 리셋, 10 세트, 11 토글 |

강의 RS 실습의 기호에는 클록 버블이 있는 예가 있다. 작업본에는 상승 에지 예와 게이트 조합 변형이 모두 있다. 문제에서 지시한 에지와 모듈의 `posedge/negedge` 또는 마스터·슬레이브 배치를 읽고 판단한다. JK의 `11`은 **이전 Q의 반전**이다.

## NOR·NAND 피드백

외부 `S,R`는 두 실습 모두 High 활성이고 `E`가 허용 신호다. NOR 코어에서는 게이트된 입력이 `S_g=S&E, R_g=R&E`이고 `Q=~(R_g|Q_bar), Q_bar=~(S_g|Q)`다. NAND 코어는 `S_n=~(S&E), R_n=~(R&E)`이며 내부 입력은 Low 활성이다.

두 구현은 외부 포트가 같다. 먼저 `gate_s`와 `gate_r`가 enable을 적용하고, `store_q`와 `store_q_bar`가 서로의 출력을 입력으로 사용한다. 프리미티브에서는 첫 번째 인수가 출력이다.

```verilog
`timescale 1ns / 1ps

module sr_latch_nor (
    input wire S, R, E,
    output wire Q, Q_bar
);
    wire S_g, R_g;

    and gate_s (S_g, S, E);
    and gate_r (R_g, R, E);
    nor store_q (Q, R_g, Q_bar);
    nor store_q_bar (Q_bar, S_g, Q);
endmodule

`timescale 1ns / 1ps

module sr_latch_nand (
    input wire S, R, E,
    output wire Q, Q_bar
);
    wire S_n, R_n;

    nand gate_s (S_n, S, E);
    nand gate_r (R_n, R, E);
    nand store_q (Q, S_n, Q_bar);
    nand store_q_bar (Q_bar, R_n, Q);
endmodule
```

| E | S R | NOR의 Q,Qbar | NAND의 Q,Qbar |
|---|---|---|---|
| 0 | 무관 | 이전 값 | 이전 값 |
| 1 | 00 | 이전 값 | 이전 값 |
| 1 | 01 | 0,1 | 0,1 |
| 1 | 10 | 1,0 | 1,0 |
| 1 | 11 | 0,0 동안 금지 | 1,1 동안 금지 |

금지 상태를 동시에 해제한 뒤의 저장값에 의존하면 안 된다. 피드백 구조의 초기 상태도 자극 전에는 X가 될 수 있다. 어떤 TB는 `force/release`로 초기 상태를 만든 후 동작을 본다. 실제 FPGA 합성에서는 의도된 게이트 피드백이 조합 루프로 검사될 수 있어 해당 실습 XDC 속성·넷과 구현 보고서를 함께 본다.

### RS 플립플롭의 두 저장 단계

`rs_ff.v`는 master와 slave를 나누어 저장한다. 두 단계가 열리는 조건을 보고 입력에 반응하는 에지를 찾는다.

```verilog
`timescale 1ns / 1ps

module rs_ff (
    input wire R, S, CLK,
    output wire Q, Q_bar
);
    wire CLK_bar, E_master, E_slave, Q_master;
    wire R_bar, hold_state, set_state, hold_term;
    wire invalid, invalid_term, D_next;

    // Preserve the forbidden-input marker in RTL simulation.
    not inv_r (R_bar, R);
    nor decode_hold (hold_state, R, S);
    and decode_set (set_state, R_bar, S);
    and combine_hold (hold_term, hold_state, Q);
    and decode_invalid (invalid, R, S);
    and mark_invalid (invalid_term, invalid, 1'bx);
    or next_q (D_next, set_state, hold_term, invalid_term);


    // Falling edge. Close the active latch before opening the other.
    not inv_clk (CLK_bar, CLK);
    nor enable_master (E_master, CLK_bar, E_slave);
    nor enable_slave (E_slave, CLK, E_master);

    rs_ff_d_stage master (.D(D_next), .E(E_master),
                           .Q(Q_master), .Q_bar());
    rs_ff_d_stage slave  (.D(Q_master), .E(E_slave),
                           .Q(Q), .Q_bar(Q_bar));
endmodule

module rs_ff_d_stage (
    input wire D, E,
    output wire Q, Q_bar
);
    wire D_bar, S_g, R_g;

    not inv_d (D_bar, D);
    and gate_s (S_g, D, E);
    and gate_r (R_g, D_bar, E);
    nor store_q (Q, R_g, Q_bar);
    nor store_q_bar (Q_bar, S_g, Q);
endmodule
```

## D 래치와 D 플립플롭의 코드

```verilog
always @* begin
    if (E) Q_latch = D;
end

always @(posedge CLK) begin
    Q_ff <= D;
end
```

첫 패턴의 미할당은 **의도적인 유지**다. 작업본 D FF의 게이트 구현은 클록 Low에서 master, High에서 slave를 열어 상승 시점의 값을 전달한다. `.Q_bar()`는 해당 인스턴스의 출력을 연결하지 않는 구문이다. 교차 NOR로 enable을 만들거나 `DONT_TOUCH`를 지정한 버전도 있다. JK를 D 경로로 만들면 `D_next=(J&Q_bar)|(~K&Q)`다. 입력 `11`이면 `D_next=Q_bar`가 된다. 강의 JK 상태표 마지막 행에는 유지로 적힌 부분이 있으나, 본문과 작업 RTL은 토글로 동작한다. 게이트 피드백이 X로 시작하면 입력을 줘도 구조에 따라 X가 남을 수 있다. 이 경우 테스트벤치 초기화 방식과 이후 토글을 구별한다.

### 게이트로 만든 D 래치

`D`와 반전된 `D`가 서로 반대인 세트·리셋 신호를 만든다. `E=0`일 때 두 입력이 닫히는 부분을 찾는다.

```verilog
`timescale 1ns / 1ps

module d_latch (
    input wire D, E,
    output wire Q, Q_bar
);
    wire D_bar, S_g, R_g;

    not inv_d (D_bar, D);
    and gate_s (S_g, D, E);
    and gate_r (R_g, D_bar, E);
    nor store_q (Q, R_g, Q_bar);
    nor store_q_bar (Q_bar, S_g, Q);
endmodule
```

### 게이트로 만든 D 플립플롭

`Q_master`는 첫 단계의 기억값이고 두 번째 단계의 입력이다. 실제 RTL에서 `CLK`와 `CLK_bar`가 각각 어느 enable에 걸리는지 따라간다.

```verilog
`timescale 1ns / 1ps

module d_ff (
    input wire D, CLK,
    output wire Q, Q_bar
);
    wire CLK_bar, E_master, E_slave, Q_master;

    // Rising edge. Close the active latch before opening the other.
    not inv_clk (CLK_bar, CLK);
    nor enable_master (E_master, CLK, E_slave);
    nor enable_slave (E_slave, CLK_bar, E_master);

    d_ff_d_stage master (.D(D), .E(E_master),
                           .Q(Q_master), .Q_bar());
    d_ff_d_stage slave  (.D(Q_master), .E(E_slave),
                           .Q(Q), .Q_bar(Q_bar));
endmodule

module d_ff_d_stage (
    input wire D, E,
    output wire Q, Q_bar
);
    wire D_bar, S_g, R_g;

    not inv_d (D_bar, D);
    and gate_s (S_g, D, E);
    and gate_r (R_g, D_bar, E);
    nor store_q (Q, R_g, Q_bar);
    nor store_q_bar (Q_bar, S_g, Q);
endmodule
```

표에서 `상승 직후`는 에지에서 읽은 값이 출력에 반영된 시점을 뜻한다. 예를 들어 두 출력이 1인 상태에서 클록을 High로 유지하며 `D`만 0으로 바꾸면, 열린 D 래치는 0을 전달한다. D 플립플롭은 직전 상승 에지에 읽은 1을 유지한다. 다음 상승에서도 `D=0`이면 그때 D 플립플롭도 0을 저장한다.

| 자극(초기 Q=0) | D 래치(E=CLK) | 상승 에지 D FF |
|---|---|---|
| CLK 상승 직전 D=1, 상승 직후 값을 읽음 | 1 | 1 |
| CLK=1 중간에 D=0으로 바꿈 | 0 | 1 |
| CLK 하강, D=0 유지 | 0 | 1 |
| 다음 CLK 상승, D=0 | 0 | 0 |

### JK의 다음 상태

`jk_ff`는 `D_next`로 JK의 동작을 먼저 결정하고, 뒤 단계에서 저장한다. `Q=0`이면 `set_term`, `Q=1`이면 `hold_term`이 다음 값에 영향을 준다.

```verilog
`timescale 1ns / 1ps

module jk_ff (
    input wire J, K, CLK,
    output wire Q, Q_bar
);
    wire CLK_bar, E_master, E_slave, Q_master;
    wire K_bar, set_term, hold_term, D_next;

    // D_next = J*Q_bar + K_bar*Q.
    not inv_k (K_bar, K);
    and combine_j (set_term, J, Q_bar);
    and combine_k (hold_term, K_bar, Q);
    or next_q (D_next, set_term, hold_term);


    // Rising edge. Close the active latch before opening the other.
    not inv_clk (CLK_bar, CLK);
    nor enable_master (E_master, CLK, E_slave);
    nor enable_slave (E_slave, CLK_bar, E_master);

    jk_ff_d_stage master (.D(D_next), .E(E_master),
                           .Q(Q_master), .Q_bar());
    jk_ff_d_stage slave  (.D(Q_master), .E(E_slave),
                           .Q(Q), .Q_bar(Q_bar));
endmodule

module jk_ff_d_stage (
    input wire D, E,
    output wire Q, Q_bar
);
    wire D_bar, S_g, R_g;

    not inv_d (D_bar, D);
    and gate_s (S_g, D, E);
    and gate_r (R_g, D_bar, E);
    nor store_q (Q, R_g, Q_bar);
    nor store_q_bar (Q_bar, S_g, Q);
endmodule
```

## 테스트벤치에서 값이 바뀌는 시점 확인

D 플립플롭 실습의 TB는 `CLK`를 5ns마다 토글하고 `D`를 10ns마다 준다. 예를 들어 20ns에 `D=1`을 주면 뒤이은 25ns 상승에서 `Q=1`을 관찰할 수 있다. 위 표처럼 클록이 High인 중간에 D를 바꾸는 자극을 추가해 래치와 비교할 수도 있다.

```verilog
`timescale 1ns / 1ps

module d_ff_tb;
    reg D, CLK;
    wire Q, Q_bar;

    d_ff uut (.D(D), .CLK(CLK), .Q(Q), .Q_bar(Q_bar));

    always #5 CLK = ~CLK;

    initial begin
        CLK = 1'b0;

        D = 1'b0; #10;
        D = 1'b0; #10;
        D = 1'b1; #10;
        D = 1'b0; #10;
        D = 1'b1; #10;
        D = 1'b1; #10;

        $finish;
    end
endmodule
```

RS/JK TB는 먼저 유효한 세트 또는 리셋을 주고, 클록이 움직이지 않는 구간에서 입력을 바꾼 뒤 출력을 비교한다. 래치 실험은 enable이 열린 구간과 닫힌 구간을 둘 다 본다.

## 보드에서 한 번씩 클록 주기

`manual_clock`은 `STEP`을 FF 두 개로 넘겨 안정 여부를 확인하고, 충분히 오래 유지되면 `clean_clk`를 바꾼다. `d_ff_board`에서 이 출력을 `core`의 클록으로 연결한다. 보드 Design Top을 `d_ff_board`로 두어야 아래 XDC의 포트 이름이 맞는다.

```verilog
module manual_clock #(
    parameter integer STABLE_CYCLES = 1000000  // 10 ms at 100 MHz
) (
    input wire SYS_CLK, STEP,
    output reg clean_clk = 1'b0
);
    localparam integer COUNTER_BITS = STABLE_CYCLES > 1 ? $clog2(STABLE_CYCLES) : 1;
    (* ASYNC_REG = "TRUE" *) reg [1:0] step_sync = 2'b00;
    reg [COUNTER_BITS-1:0] stable_count = 0;

    always @(posedge SYS_CLK) begin
        step_sync <= {step_sync[0], STEP};
        if (step_sync[1] == clean_clk) begin
            stable_count <= 0;
        end else if (stable_count == STABLE_CYCLES - 1) begin
            clean_clk <= step_sync[1];
            stable_count <= 0;
        end else begin
            stable_count <= stable_count + 1'b1;
        end
    end
endmodule

module d_ff_board (
    input wire D, SYS_CLK, STEP,
    output wire Q, Q_bar
);
    wire CLK;
    manual_clock filter (.SYS_CLK(SYS_CLK), .STEP(STEP), .clean_clk(CLK));
    d_ff core (.D(D), .CLK(CLK), .Q(Q), .Q_bar(Q_bar));
endmodule
```

```tcl
# Week 1 lecture, pp. 23-25. User switches and LEDs are active-high.
set_property -dict {PACKAGE_PIN J4 IOSTANDARD LVCMOS33} [get_ports D]
set_property -dict {PACKAGE_PIN K3 IOSTANDARD LVCMOS33} [get_ports STEP]
set_property -dict {PACKAGE_PIN R4 IOSTANDARD LVCMOS33} [get_ports SYS_CLK]
set_property -dict {PACKAGE_PIN F15 IOSTANDARD LVCMOS33} [get_ports Q]
set_property -dict {PACKAGE_PIN F13 IOSTANDARD LVCMOS33} [get_ports Q_bar]
create_clock -name board_clk -period 10.000 [get_ports SYS_CLK]
# STEP is asynchronous and enters the two-register synchronizer.
set_false_path -from [get_ports STEP]
```

보드에서는 DIP0으로 D를 정한 뒤 DIP2의 STEP을 올려 Q를 읽는다. 다음 상승 에지를 주려면 STEP을 내린 뒤 다시 올린다.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w11.html)
