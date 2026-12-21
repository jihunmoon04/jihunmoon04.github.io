---
title: "7세그먼트 HEX 표시 · 포트와 자리 선택"
course: '컴퓨터공학실험2'
week: 'WEEK 08'
summary: "0~F의 세그먼트 패턴을 검산하고 XDC 순서를 확인한다."
updatedAt: 2026-12-04
---


## 어떤 LED가 켜지는가

A는 위, B는 오른쪽 위, C는 오른쪽 아래, D는 아래, E는 왼쪽 아래, F는 왼쪽 위, G는 가운데다. 공통 캐소드인 실습 보드의 세그먼트는 High가 켜짐이다. 작업본은 `{a,b,c,d}=sw`로 4비트를 풀고, `A~G`를 각자의 최소화 논리식으로 계산한다.

| HEX | ABCDEFG | HEX | ABCDEFG |
|---|---|---|---|
| 0 | 1111110 | 8 | 1111111 |
| 1 | 0110000 | 9 | 1111011 |
| 2 | 1101101 | A | 1110111 |
| 3 | 1111001 | b | 0011111 |
| 4 | 0110011 | C | 1001110 |
| 5 | 1011011 | d | 0111101 |
| 6 | 1011111 | E | 1001111 |
| 7 | 1110000 | F | 1000111 |

대문자 `B,D` 대신 모양이 구별되는 `b,d`를 쓴다. 0~F 전부 표시하므로 10~15도 유효하다. DP는 항상 0이고, `digit=8'b00000001`로 한 자리를 고정한다. `ABCDEFG`와 `GFEDCBA` 포장 순서를 바꾸면 같은 값으로 다른 획이 켜진다.

![7세그먼트 공통 캐소드 0~F 진리표와 카르노맵 논리식](./figures/segment7-hex.html)

## 카르노맵에서 Verilog로

A의 0은 `1,4,b,d`이고 나머지는 1이다. 행·열은 `00,01,11,10` 순으로 둔다. 예를 들어 `m0,m2,m8,m10` 네 모서리를 묶으면 `~b & ~d`다. 나머지도 1만 포함하는 묶음으로 덮으면 작업본의 식을 얻는다.

```verilog
module segment7 (
    input wire [3:0] sw,
    output wire A, B, C, D, E, F, G,
    output wire dp,
    output wire [7:0] digit
);

    wire a, b, c, d;

    assign {a, b, c, d} = sw;

    // Segment outputs A to G (1: on)
    assign A = (~a & b & d) | (~a & c) | (a & ~b & ~c)
                  | (a & ~d) | (~b & ~d) | (b & c);
    assign B = (~a & ~b) | (~a & ~c & ~d) | (~a & c & d)
                  | (a & ~c & d) | (~b & ~d);
    assign C = (~a & b) | (~a & ~c) | (~a & d)
                  | (a & ~b) | (~c & d);
    assign D = (~a & ~b & ~d) | (a & ~c) | (~b & c & d)
                  | (b & ~c & d) | (b & c & ~d);
    assign E = (a & b) | (a & c) | (~b & ~d) | (c & ~d);
    assign F = (~a & b & ~c) | (a & ~b) | (a & c)
                  | (b & ~d) | (~c & ~d);
    assign G = (~a & b & ~c) | (a & ~b) | (a & d)
                  | (~b & c) | (c & ~d);

    assign dp = 1'b0;
    assign digit = 8'b00000001;

endmodule
```

다른 획도 표의 해당 열만 꺼내 독립적으로 최소화한다. 전체 패턴을 구현하는 `case (sw)`에서도 모든 선택과 `default`를 대입하면 조합회로가 된다.

### 0~F를 차례로 찍는 테스트벤치

시뮬레이션 최상위 `segment7_tb`가 16개 입력을 10ns씩 준다. 파형 창에서 일곱 획을 `{A,B,C,D,E,F,G}` 순서로 읽고 위 표와 비교한다. `dp`와 `digit`도 함께 올려 고정값을 확인한다.

```verilog
`timescale 1ns / 1ps

module segment7_tb;
    reg [3:0] sw;
    wire A, B, C, D, E, F, G;
    wire dp;
    wire [7:0] digit;

    segment7 uut (
        .sw(sw),
        .A(A),
        .B(B),
        .C(C),
        .D(D),
        .E(E),
        .F(F),
        .G(G),
        .dp(dp),
        .digit(digit)
    );

    initial begin
        sw = 4'h0; #10;
        sw = 4'h1; #10;
        sw = 4'h2; #10;
        sw = 4'h3; #10;
        sw = 4'h4; #10;
        sw = 4'h5; #10;
        sw = 4'h6; #10;
        sw = 4'h7; #10;
        sw = 4'h8; #10;
        sw = 4'h9; #10;
        sw = 4'hA; #10;
        sw = 4'hB; #10;
        sw = 4'hC; #10;
        sw = 4'hD; #10;
        sw = 4'hE; #10;
        sw = 4'hF; #10;
        $finish;
    end
endmodule
```

**숫자 2를 파형에서 읽기.** TB는 20 ns에 `sw=4'h2`를 대입한다. 출력이 갱신된 뒤 `{A,B,C,D,E,F,G}=1101101`을 확인한다. 1인 위치를 위 표의 획 이름으로 바꾸면 A·B·D·E·G가 켜지고 C·F는 꺼진다. `dp=0`, `digit[0]=1`이므로 점을 끈 상태로 첫 자리에 이 모양을 표시한다.

## 보드에서 확인하기

`segment7.xdc`에서 앞의 네 줄은 입력 스위치, 다음 여덟 줄은 획과 DP, 마지막 여덟 줄은 자리 선택이다.

```tcl
set_property -dict {PACKAGE_PIN J4 IOSTANDARD LVCMOS33} [get_ports {sw[3]}]
set_property -dict {PACKAGE_PIN L3 IOSTANDARD LVCMOS33} [get_ports {sw[2]}]
set_property -dict {PACKAGE_PIN K3 IOSTANDARD LVCMOS33} [get_ports {sw[1]}]
set_property -dict {PACKAGE_PIN M2 IOSTANDARD LVCMOS33} [get_ports {sw[0]}]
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

8주차 XDC는 DIP0(J4)을 `sw[3]`에, DIP3(M2)을 `sw[0]`에 연결한다. `1`을 표시하려면 `sw[0]`에 연결된 스위치를 켠다. 숫자 `8`은 모든 획과 DP·자리 선택을 확인하기 좋다. 일부 획이 틀리면 A와 a처럼 **대소문자가 다른 신호**를 구별하고 출력 포트와 핀을 대조한다.

파형에서 본 숫자 2를 보드에서 재현하려면 `sw[3:0]=0010`을 만들어야 한다. 위 XDC에서 `sw[1]`의 물리 핀은 K3이므로, 핀 맵에서 K3에 대응하는 DIP2만 켠다.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w08.html)
