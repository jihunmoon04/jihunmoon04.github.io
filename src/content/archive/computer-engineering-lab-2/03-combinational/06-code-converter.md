---
title: "1비트 가산·감산과 8421→2421 변환"
course: '컴퓨터공학실험2'
week: 'WEEK 06'
summary: "진리표에서 Verilog로 옮기고 SOP·POS와 NAND·NOR 구현을 대조한다."
updatedAt: 2026-12-03
---


## 가산기와 감산기

| 회로 | 결과식 | 자리올림 또는 빌림 |
|---|---|---|
| Half Adder | `s=a^b` | `c=a&b` |
| Full Adder | `p=a^b; s=p^cin;` | `cout=(a&b) \| (p&cin)` |
| Half Subtractor | `d=a^b` | `b_out=~a&b` |
| Full Subtractor | `p=a^b; d=p^bin;` | `b_out=(~a&b) \| (~p&bin)` |

### 반가산기와 반감산기

두 모듈은 결과 비트를 XOR로 구한다. 반가산기의 자리올림은 두 입력이 모두 1일 때, 반감산기의 빌림은 `0-1`일 때 켜진다.

```verilog
`timescale 1ns / 1ps

module half_adder(
    input  wire a,
    input  wire b,
    output wire s,
    output wire c
);

    assign s = a ^ b;
    assign c = a & b;

endmodule

`timescale 1ns / 1ps

module half_subtractor(
    input  wire a,
    input  wire b,
    output wire d,
    output wire bout
);

    assign d = a ^ b;
    assign bout = (~a) & b;

endmodule
```

### 전가산기와 전감산기

이전 자리에서 전해진 `cin`이나 `bin`을 한 비트 더 받는다. 첫 번째 XOR 결과를 다음 XOR와 자리올림·빌림 식에 재사용한다.

```verilog
`timescale 1ns / 1ps

module full_adder(
    input  wire a,
    input  wire b,
    input  wire cin,
    output wire s,
    output wire cout
);

    wire ab, c1, c2;

    assign ab = a ^ b;
    assign s = ab ^ cin;
    assign c1 = a & b;
    assign c2 = ab & cin;
    assign cout = c1 | c2;

endmodule

`timescale 1ns / 1ps

module full_subtractor(
    input  wire a,
    input  wire b,
    input  wire bin,
    output wire d,
    output wire bout
);

    wire ab, b1, b2;

    assign ab = a ^ b;
    assign d = ab ^ bin;
    assign b1 = (~ab) & bin;
    assign b2 = (~a) & b;
    assign bout = b1 | b2;

endmodule
```

<table><thead><tr><th>A B I</th><th>Sum, Carry</th><th>Diff, Borrow</th></tr></thead><tbody>
<tr><td>000</td><td>00</td><td>00</td></tr><tr><td>001</td><td>10</td><td>11</td></tr>
<tr><td>010</td><td>10</td><td>11</td></tr><tr><td>011</td><td>01</td><td>01</td></tr>
<tr><td>100</td><td>10</td><td>10</td></tr><tr><td>101</td><td>01</td><td>00</td></tr>
<tr><td>110</td><td>01</td><td>00</td></tr><tr><td>111</td><td>11</td><td>11</td></tr>
</tbody></table>

표에서 I는 가산 때 `cin`, 감산 때 `bin`이다. 반가산·반감산은 I=0인 네 행으로 확인한다. TB에서는 `{a,b,cin}` 또는 `{a,b,bin}`을 0부터 7까지 바꾼다. 감산은 결과의 비트와 음수 발생 여부를 각각 검사한다. 예를 들어 `0-1-1=-2`이면 한 비트 차는 0이고 빌림은 1이다.

전가산기 검증 코드는 여덟 입력에서 예상 합을 두 비트로 계산하고 자리올림과 결과를 함께 비교한다.

```verilog
`timescale 1ns / 1ps
module full_adder_tb;
    reg cin, b, a;
    wire s, cout;
    reg [1:0] expected;
    integer i;
    full_adder dut(.cin(cin), .b(b), .a(a), .s(s), .cout(cout));
    initial begin
        $display("cin b a | s cout");
        for (i=0; i<8; i=i+1) begin
            {cin,b,a} = i;
            #10;
            expected = {1'b0,a} + {1'b0,b} + {1'b0,cin};
            $display("%b | %b", {cin,b,a}, {s,cout});
            if ({cout,s} !== expected) $fatal(1, "full_adder: input %0d mismatch", i);
        end
        $display("PASS full_adder: 8 combinations");
        $finish;
    end
endmodule
```

## 8421에서 2421로

입력 `abcd`의 가중치는 8,4,2,1이고 2421 출력의 가중치는 2,4,2,1이다. 2421 코드에는 합이 같은 조합이 있으므로 아래에 정의된 자릿수별 코드와 같은지 검사한다.

| 10진수 | 입력 | 출력 | 10진수 | 입력 | 출력 |
|---|---|---|---|---|---|
| 0 | 0000 | 0000 | 5 | 0101 | 1011 |
| 1 | 0001 | 0001 | 6 | 0110 | 1100 |
| 2 | 0010 | 0010 | 7 | 0111 | 1101 |
| 3 | 0011 | 0011 | 8 | 1000 | 1110 |
| 4 | 0100 | 0100 | 9 | 1001 | 1111 |

10~15가 들어오지 않는 입력 규격이므로 카르노맵에서는 X(자유롭게 쓸 수 있는 칸)로 둔다. 그 X는 Verilog 시뮬레이션의 미정 신호 `1'bx`와 용도가 다르다.

## 카르노맵을 쓰고 NAND·NOR에 옮기기

행 `ab`, 열 `cd`를 둘 다 `00,01,11,10` 순으로 쓴다. 네 모서리도 한 묶음이 될 수 있다. SOP는 1을, POS는 0을 묶는다. 2의 거듭제곱 크기의 직사각형으로 묶고, 필요할 때 X를 포함하거나 묶음을 겹친다. SOP에선 고정 1이 그대로, 고정 0은 보수다. POS에선 반대로 고정 0이 그대로, 고정 1은 보수다.

| `y[3]` | cd=00 | 01 | 11 | 10 |
|---|---|---|---|---|
| ab=00 | 0 | 0 | 0 | 0 |
| 01 | 0 | 1 | 1 | 1 |
| 11 | X | X | X | X |
| 10 | 1 | 1 | X | X |

SOP에서 아래 두 행을 묶으면 `a`, `b=1`인 두 행에서 오른쪽 두 열을 묶으면 `bc`, 그 두 행의 가운데 두 열을 묶으면 `bd`가 된다. POS에서 `a=0,b=0`인 행을 묶으면 `(a+b)`다. `b=1,c=0,d=0`인 0과 X를 묶으면 `(~b+c+d)`다.

| 출력 | 값이 1인 유효 입력(10진) | SOP | POS |
|---|---|---|---|
| y[3] | 5,6,7,8,9 | `a+bc+bd` | `(a+b)(~b+c+d)` |
| y[2] | 4,6,7,8,9 | `a+bc+b~d` | `(a+b)(~b+c+~d)` |
| y[1] | 2,3,5,8,9 | `a+~bc+b~cd` | `(~b+d)(~b+~c)(a+b+c)` |
| y[0] | 1,3,5,7,9 | `d` | `d` |

`+`는 이 표에서 논리합이다. 코드에서는 `|`를 쓴다. SOP를 NAND만으로 구현하면 각 곱 항을 NAND, 마지막 합을 그 출력들의 NAND로 만든다. POS는 각 합 항을 NOR, 마지막 곱을 그 출력들의 NOR로 만든다.

### NAND와 NOR 두 구현

`bcd2421_nand`는 입력을 같은 NAND에 두 번 연결해 보수를 만든다. `y[3]`에서 `na`와 두 곱 항의 보수를 마지막 NAND에 넣으면 `a+bc+bd`가 된다.

```verilog
`timescale 1ns / 1ps

module bcd2421_nand(
    input  wire a,
    input  wire b,
    input  wire c,
    input  wire d,
    output wire [3:0] y
);

    wire na, nb, nc, nd;

    // A NAND gate with tied inputs gives the complement.
    assign na = ~(a & a);
    assign nb = ~(b & b);
    assign nc = ~(c & c);
    assign nd = ~(d & d);

    // NAND of NAND product terms (SOP).
    assign y[3] = ~(~(b & d) & ~(b & c) & na);
    assign y[2] = ~(~(b & nd) & ~(b & c) & na);
    assign y[1] = ~(~(nb & c) & ~(b & nc & d) & na);
    assign y[0] = d;

endmodule
```

`bcd2421_nor`의 `y[3]`은 두 합 항을 각각 NOR한 다음, 두 결과를 다시 NOR한다. 두 구현에서 최하위 비트는 모두 `d`와 같다.

```verilog
`timescale 1ns / 1ps

module bcd2421_nor(
    input  wire a,
    input  wire b,
    input  wire c,
    input  wire d,
    output wire [3:0] y
);

    wire nb, nc, nd;

    // A NOR gate with tied inputs gives the complement.
    assign nb = ~(b | b);
    assign nc = ~(c | c);
    assign nd = ~(d | d);

    // NOR of NOR sum terms (POS).
    assign y[3] = ~(~(nb | c | d) | ~(a | b));
    assign y[2] = ~(~(nb | c | nd) | ~(a | b));
    assign y[1] = ~(~(nb | d) | ~(nb | nc) | ~(a | b | c));
    assign y[0] = d;

endmodule
```

**NAND 구현에서 출력 한 비트 계산하기.** 10진수 5의 입력은 `a,b,c,d=0,1,0,1`이다. `y[3]`으로 들어가는 세 항은 `~(b&d)=0`, `~(b&c)=1`, `na=1`이다. 마지막 NAND가 `~(0&1&1)=1`을 내므로, 변환 표에서 5에 대응하는 `1011`의 맨 왼쪽 비트와 일치한다.

### 유효 입력을 테스트벤치로 확인

`case`가 기대값을 만들고 `if (i<10 && …)`에서 두 출력을 함께 검사한다. 입력 10~15도 파형에서 관찰할 수 있지만 채점 조건에 포함되지 않는다.

```verilog
`timescale 1ns / 1ps
module bcd2421_tb;
    reg a,b,c,d;
    wire [3:0] y, y_nor;
    reg [3:0] expected;
    integer i;
    bcd2421_nand dut(.a(a),.b(b),.c(c),.d(d),.y(y));
    bcd2421_nor reference_nor(.a(a),.b(b),.c(c),.d(d),.y(y_nor));
    initial begin
        $display("Decimal | 8421 | NAND 2421 | NOR 2421");
        for (i=0; i<16; i=i+1) begin
            {a,b,c,d}=i;
            #10;
            case(i)
                0: expected=4'b0000;
                1: expected=4'b0001;
                2: expected=4'b0010;
                3: expected=4'b0011;
                4: expected=4'b0100;
                5: expected=4'b1011;
                6: expected=4'b1100;
                7: expected=4'b1101;
                8: expected=4'b1110;
                9: expected=4'b1111;
                default: expected=4'bxxxx;
            endcase
            $display("%0d | %b | %b | %b", i, {a,b,c,d}, y, y_nor);
            if (i<10 && (y !== expected || y_nor !== expected))
                $fatal(1,"Converter mismatch: decimal %0d",i);
        end
        $display("PASS converter: all 10 valid BCD inputs, both gate forms");
        $finish;
    end
endmodule
```

**검산** `0101`을 넣으면 `1011`이다. NAND·NOR 버전은 규격에 포함된 0~9에서 비교한다. 보드에서는 네 입력 스위치와 네 출력 LED의 MSB·LSB 매핑을 확인한다.

### FPGA에서 0101을 입력하기

`bcd2421.xdc`에서는 DIP0이 최상위 입력 `a`, LED0이 최상위 출력 `y[3]`이다. `0101`을 만들려면 DIP1과 DIP3을 켜고, LED0부터 읽으면 `1011`이 된다.

```tcl
set_property -dict {PACKAGE_PIN J4 IOSTANDARD LVCMOS33} [get_ports {a}]
set_property -dict {PACKAGE_PIN L3 IOSTANDARD LVCMOS33} [get_ports {b}]
set_property -dict {PACKAGE_PIN K3 IOSTANDARD LVCMOS33} [get_ports {c}]
set_property -dict {PACKAGE_PIN M2 IOSTANDARD LVCMOS33} [get_ports {d}]
set_property -dict {PACKAGE_PIN F15 IOSTANDARD LVCMOS33} [get_ports {y[3]}]
set_property -dict {PACKAGE_PIN F13 IOSTANDARD LVCMOS33} [get_ports {y[2]}]
set_property -dict {PACKAGE_PIN F14 IOSTANDARD LVCMOS33} [get_ports {y[1]}]
set_property -dict {PACKAGE_PIN F16 IOSTANDARD LVCMOS33} [get_ports {y[0]}]
```

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w06.html)
