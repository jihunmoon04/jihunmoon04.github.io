---
title: "디코더·인코더·MUX·DEMUX"
course: '컴퓨터공학실험2'
week: 'WEEK 09'
summary: "선택 비트 순서, one-hot, active-low 출력을 코드에서 구분한다."
updatedAt: 2026-12-03
---


## 디코더와 인코더

2→4 디코더는 입력 `{A,B}`를 주소로 해 한 출력만 선택한다. AND형의 `D0=~A&~B, D1=~A&B, D2=A&~B, D3=A&B`를 각각 뒤집으면 NAND형이다. 다음 표의 왼쪽 출력이 D0다.

| AB | D0~D3 AND | D0~D3 NAND |
|---|---|---|
| 00 | 1000 | 0111 |
| 01 | 0100 | 1011 |
| 10 | 0010 | 1101 |
| 11 | 0001 | 1110 |

### AND형과 NAND형

포트와 선택 조건은 같고 출력 극성을 결정하는 부정 기호만 다르다. 예를 들어 `AB=10`에서 AND형 `D2`는 1, NAND형 `D2`는 0이다.

```verilog
module decoder2to4_and (
    input wire A, B,
    output wire D0, D1, D2, D3
);

    assign D0 = ~A & ~B;
    assign D1 = ~A & B;
    assign D2 = A & ~B;
    assign D3 = A & B;

endmodule

module decoder2to4_nand (
    input wire A, B,
    output wire D0, D1, D2, D3
);

    assign D0 = ~(~A & ~B);
    assign D1 = ~(~A & B);
    assign D2 = ~(A & ~B);
    assign D3 = ~(A & B);

endmodule
```

### 4→2 인코더

4→2 인코더는 한 입력만 1이라고 가정하고, 그 위치를 2비트로 돌려준다. `I0,I1,I2,I3` 순서로 `1000→00`, `0100→01`, `0010→10`, `0001→11`이다. 식은 `Y1=I2|I3`과 `Y0=I1|I3`이다. 단순 OR 인코더에서 동시에 여러 입력이 1이면 결과에 우선순위 의미가 없다. 실습 RTL은 이름을 `A,B,C,D = I3,I2,I1,I0`로 두고 `{E1,E0}`를 결과로 읽는다. `E0=A|C`, `E1=A|B`다.

```verilog
module encoder4to2 (
    input wire A, B, C, D,
    output wire E0, E1
);

    assign E0 = A | C;
    assign E1 = A | B;

endmodule
```

### BCD→Decimal 디코더

BCD→Decimal은 `A3`가 MSB인 `{A3,A2,A1,A0}`를 0~9와 비교한다. 작업본의 74HC42 방식은 `Yk=~(bcd==k)`라서 선택된 출력만 0이다. 입력 10~15에 대해서는 모든 출력이 1이다. 출력의 명시적인 보수식으로 극성을 판단한다.

```verilog
module bcd_to_decimal (
    input wire A0, A1, A2, A3,
    output wire Y0, Y1, Y2, Y3, Y4, Y5, Y6, Y7, Y8, Y9
);

    wire [3:0] bcd;

    assign bcd = {A3, A2, A1, A0};

    assign Y0 = ~(bcd == 4'd0);
    assign Y1 = ~(bcd == 4'd1);
    assign Y2 = ~(bcd == 4'd2);
    assign Y3 = ~(bcd == 4'd3);
    assign Y4 = ~(bcd == 4'd4);
    assign Y5 = ~(bcd == 4'd5);
    assign Y6 = ~(bcd == 4'd6);
    assign Y7 = ~(bcd == 4'd7);
    assign Y8 = ~(bcd == 4'd8);
    assign Y9 = ~(bcd == 4'd9);

endmodule
```

## 선택과 분배

실습 코드는 소문자 `a`가 선택 LSB이고 `b`가 MSB다. 대문자 A, B, C, D는 MUX의 데이터 또는 DEMUX의 출력이다.

| 선택 `{b,a}` | MUX `y` | DEMUX `A B C D` |
|---|---|---|
| 00 | A | F 0 0 0 |
| 01 | B | 0 F 0 0 |
| 10 | C | 0 0 F 0 |
| 11 | D | 0 0 0 F |

```verilog
module mux4to1 (
    input wire A, B, C, D,
    input wire a, b,
    output wire y
);

    wire na, nb;
    wire tA, tB, tC, tD;

    not (na, a);
    not (nb, b);

    and (tA, A, na, nb);
    and (tB, B, a, nb);
    and (tC, C, na, b);
    and (tD, D, a, b);

    or (y, tA, tB, tC, tD);

endmodule
```

`assign y = b ? (a ? D : C) : (a ? B : A);`로도 같은 선택을 구현한다. DEMUX는 데이터 `F`를 해당 선택항과 AND한다. `F=0`이면 네 출력 모두 0이다.

```verilog
module demux1to4 (
    input wire F, a, b,
    output wire A, B, C, D
);

    assign A = F & ~b & ~a;
    assign B = F & ~b &  a;
    assign C = F &  b & ~a;
    assign D = F &  b &  a;

endmodule
```

## 결과보고서에서 추가로 확인한 회로

우선순위 인코더는 여러 입력이 1일 때 `A > B > C > D` 순서로 선택한다. `E1=A|B`, `E0=A|(~B&C)`이며 `V=A|B|C|D`가 유효 입력을 표시한다. `ABCD=0110`에 단순 OR 버전은 `11`, 우선순위 버전은 `10`을 낸다. 입력이 전부 0이면 `E1E0=00,V=0`이라 D만 1인 경우와 구별된다.

```verilog
module priority4to2 (
    input wire A, B, C, D,
    output wire E0, E1, V
);
    assign E1 = A | B;
    assign E0 = A | (~B & C);
    assign V  = A | B | C | D;
endmodule
```

DEMUX를 두 단계로 연결하면 4→16 디코더가 된다. 상위 두 비트 `X[3:2]`로 네 그룹 중 하나에만 1을 전달하고, 선택된 그룹 안에서는 하위 `X[1:0]`가 네 출력 중 하나를 고른다. `generate for`의 `genvar g`는 합성·엘라보레이션 시 인스턴스 네 개를 만든다. `X=4'b1011`에서는 그룹 2의 오프셋 3, 즉 `Y[11]`이 1이다. 아래 `generate` 블록에서 반복되는 것은 테스트 입력이 아니라 DEMUX 인스턴스다.

```verilog
module decoder4to16_demux (
    input wire [3:0] X,
    output wire [15:0] Y
);
    wire [3:0] group_en;
    genvar g;

    demux1to4 upper_stage (
        .F(1'b1), .a(X[2]), .b(X[3]),
        .A(group_en[0]), .B(group_en[1]),
        .C(group_en[2]), .D(group_en[3])
    );

    generate
        for (g = 0; g < 4; g = g + 1) begin : group
            demux1to4 lower_stage (
                .F(group_en[g]), .a(X[0]), .b(X[1]),
                .A(Y[4*g]),   .B(Y[4*g+1]),
                .C(Y[4*g+2]), .D(Y[4*g+3])
            );
        end
    endgenerate
endmodule
```

## TB·보드 검증

MUX TB에서 `{A,B,C,D}=4'b1000`은 A만 1로 둔다. 이어지는 네 선택 입력 중 첫 구간에서만 `y`가 1이다. 이 순서를 데이터 B, C, D에도 반복한다.

```verilog
`timescale 1ns / 1ps

module mux4to1_tb;
    reg A, B, C, D;
    reg a, b;
    wire y;

    mux4to1 uut (
        .A(A),
        .B(B),
        .C(C),
        .D(D),
        .a(a),
        .b(b),
        .y(y)
    );

    initial begin
        {A, B, C, D} = 4'b1000;
        {b, a} = 2'b00; #10;
        {b, a} = 2'b01; #10;
        {b, a} = 2'b10; #10;
        {b, a} = 2'b11; #10;

        {A, B, C, D} = 4'b0100;
        {b, a} = 2'b00; #10;
        {b, a} = 2'b01; #10;
        {b, a} = 2'b10; #10;
        {b, a} = 2'b11; #10;

        {A, B, C, D} = 4'b0010;
        {b, a} = 2'b00; #10;
        {b, a} = 2'b01; #10;
        {b, a} = 2'b10; #10;
        {b, a} = 2'b11; #10;

        {A, B, C, D} = 4'b0001;
        {b, a} = 2'b00; #10;
        {b, a} = 2'b01; #10;
        {b, a} = 2'b10; #10;
        {b, a} = 2'b11; #10;

        $finish;
    end
endmodule
```

MUX TB에서 `a=1, b=0`이면 선택값은 `{b,a}=01`이다. 이때 활성화되는 곱 항은 `tB=B & a & ~b` 하나라 `y=B`가 된다. 그래서 A만 1로 둔 첫 입력 그룹에서는 `y=0`이고, B만 1로 둔 다음 그룹에서 같은 선택을 주면 `y=1`이다. DEMUX에서는 같은 선택으로 `F=1`을 B에만 보낸다.

디코더는 선택값 4개와 BCD 입력 16개를 확인한다. NAND 디코더에서 `AB=10`이면 `D2=0`이고 위 표 순서로 `1101`이다. 1에서 켜지는 LED에 연결하면 선택된 D2의 LED가 꺼지고 다른 세 LED가 켜진다.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w09.html)
