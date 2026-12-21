---
title: "AND·OR·NOT · 중간 신호를 파형으로 읽기"
course: '컴퓨터공학실험2'
week: 'WEEK 03'
summary: "다중 입력과 캐스케이드 구현을 같은 테스트 조건에서 비교한다."
updatedAt: 2026-12-03
---


## 회로에서 Verilog로

| 회로 | 직접 구현 | 두 입력 게이트를 이어 쓰는 구현 |
|---|---|---|
| 3입력 AND | `a & b & c` | `d=a&b`, `e=d&c` |
| 4입력 AND | `a & b & c & d` | `e=a&b`, `f=e&c`, `g=f&d` |
| 3입력 OR | `a \| b \| c` | `d=a\|b`, `e=d\|c` |
| 4입력 OR | `a \| b \| c \| d` | `e=a\|b`, `f=e\|c`, `g=f\|d` |
| NOT / BUF | `~a` / `a` | BUF는 `~(~a)`로도 표현 가능 |

출력 포트 이름은 파일마다 다르다. 표의 4입력 직렬 구현에서 `e,f`는 중간값, `g`가 비교할 최종값이다. AND는 모두 1일 때, OR는 하나라도 1일 때 최종값이 1이다. 중간값과 최종값을 모두 LED에 연결하면 어디까지 신호가 전달됐는지 확인하기 쉽다.

### 직렬 AND와 OR의 RTL

`and4_b.v`와 `or4_b.v`에서 첫 두 신호를 합친 결과가 `e`, 세 번째 입력까지 합친 결과가 `f`, 네 번째 입력까지 합친 결과가 `g`다. 두 코드에서 연산자 하나가 바뀌었을 때 중간 파형을 비교한다.

```verilog
`timescale 1ns / 1ps

module and4_b (
    input  a,
    input  b,
    input  c,
    input  d,
    output e,
    output f,
    output g
);
    assign e = a & b;
    assign f = e & c;
    assign g = f & d;

endmodule

`timescale 1ns / 1ps

module or4_b (
    input  a,
    input  b,
    input  c,
    input  d,
    output e,
    output f,
    output g
);
    assign e = a | b;
    assign f = e | c;
    assign g = f | d;

endmodule
```

## TB에서 입력 16개 만들기

`tb_and4_b.v`는 `and4_b`를 연결하고 정수 `i`로 입력 네 비트를 만든다. 출력 `e,f,g`를 모두 파형 창에 올린다.

```verilog
`timescale 1ns / 1ps

module tb_and4_b;
    reg a, b, c, d;
    wire e, f, g;

    and4_b uut (
        .a(a),
        .b(b),
        .c(c),
        .d(d),
        .e(e),
        .f(f),
        .g(g)
    );

    integer i;

    initial begin
        a = 0; b = 0; c = 0; d = 0;
        #20;

        for (i = 0; i < 16; i = i + 1) begin
            {a, b, c, d} = i;
            #20;
        end

        #20;
        $finish;
    end
endmodule
```

`{a,b,c,d}=i;`는 `i`의 하위 4비트를 왼쪽부터 나눠 준다. `i=9`이면 `1001`이며 `a`가 MSB다. `tb_and4_b`는 초기 0000을 20ns 유지한 후, `for` 루프로 다시 0000부터 각 20ns간 준다. 따라서 파형의 첫 0000 구간이 40ns인 것은 정상이다. 입력을 전부 비교할 때는 `g !== (&{a,b,c,d})`처럼 기대 모델과 비교할 수 있다. `out1`과 `out2`를 함께 기록할 때도 같은 입력·시점의 **최종** 신호끼리 비교한다.

| A B C D | AND E F G | OR E F G |
|---|---|---|
| 0 0 0 0 | 0 0 0 | 0 0 0 |
| 1 0 1 1 | 0 0 0 | 1 1 1 |
| 1 1 0 1 | 1 0 0 | 1 1 1 |
| 1 1 1 1 | 1 1 1 | 1 1 1 |

직접형도 함께 시험할 때는 다음 코드의 `direct_y`와 `cascaded_y`를 비교한다. 각 벡터는 왼쪽부터 3입력 AND, 4입력 AND, 3입력 OR, 4입력 OR의 결과를 담는다.

```verilog
module lecture_and_or (
    input wire [3:0] v,
    output wire [3:0] direct_y, cascaded_y
);
    wire and2 = v[3] & v[2];
    wire or2 = v[3] | v[2];

    assign direct_y = {(&v[3:1]), (&v), (|v[3:1]), (|v)};
    assign cascaded_y[3] = and2 & v[1];
    assign cascaded_y[2] = cascaded_y[3] & v[0];
    assign cascaded_y[1] = or2 | v[1];
    assign cascaded_y[0] = cascaded_y[1] | v[0];
endmodule
```

이 자동 검사 TB는 같은 입력에서 두 출력 버스가 다르면 해당 벡터를 출력한다. 파형에서 확인한 등가 관계를 코드로 검사한 것이다.

```verilog
`timescale 1ns/1ps
module lecture_and_or_tb;
    reg [3:0] v;
    wire [3:0] direct_y, cascaded_y;
    integer i;
    lecture_and_or dut(v,direct_y,cascaded_y);
    initial begin
        for (i=0; i<16; i=i+1) begin
            v=i[3:0]; #1;
            if (direct_y !== cascaded_y)
                $fatal(1, "mismatch v=%b", v);
        end
        $display("PASS lecture_and_or_tb");
        $finish;
    end
endmodule
```

**파형 한 구간 따라가기.** 이 TB는 처음 20 ns 동안 `0000`을 준 뒤 루프의 `i=0`에서 같은 값을 20 ns 더 유지한다. `i=1`이 대입되는 40 ns에는 `{a,b,c,d}=0001`이다. AND형에서는 `e=0, f=0, g=0`을 읽는다. 같은 입력을 OR형에 주면 앞의 세 입력은 모두 0이어서 `e=f=0`이고, 마지막 `d=1` 때문에 `g=1`이다.

## FPGA 핀 연결

재현한 `and_or4_board.xdc`는 제출 RTL의 A~D를 DIP0~3에, E~G를 LED0~2에 연결한다.

```tcl
# Use with and4_b or or4_b. A is physical DIP0.
set_property -dict {PACKAGE_PIN J4 IOSTANDARD LVCMOS33} [get_ports {a}]
set_property -dict {PACKAGE_PIN L3 IOSTANDARD LVCMOS33} [get_ports {b}]
set_property -dict {PACKAGE_PIN K3 IOSTANDARD LVCMOS33} [get_ports {c}]
set_property -dict {PACKAGE_PIN M2 IOSTANDARD LVCMOS33} [get_ports {d}]
set_property -dict {PACKAGE_PIN F15 IOSTANDARD LVCMOS33} [get_ports {e}]
set_property -dict {PACKAGE_PIN F13 IOSTANDARD LVCMOS33} [get_ports {f}]
set_property -dict {PACKAGE_PIN F14 IOSTANDARD LVCMOS33} [get_ports {g}]
```

최종 논리값이 같아도 실제 전파 지연이 같다고 단정할 수 없다. 평균 전파 지연은 `(tPHL+tPLH)/2`이고, RTL Behavioral Simulation의 무지연 모델과 실제 경로의 지연을 구별한다. 구현 단계에서 LUT 최적화로 두 구현이 유사해질 수도 있다. 핀 지정과 다운로드 순서는 [1주차](/archive/computer-engineering-lab-2/01-fpga-verilog/01-fpga)에서 확인한다.

**연습** 4입력 OR에 `0001`을 주면 `e=0,f=0,g=1`이다. 같은 조건을 AND에 주면 `0,0,0`이다. TB에서 이 입력이 `i=1`에 해당하는 이유를 설명해 보자.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w03.html)
