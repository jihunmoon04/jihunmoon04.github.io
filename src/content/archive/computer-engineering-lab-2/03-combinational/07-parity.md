---
title: "패리티 생성·검사와 2비트 비교기"
course: '컴퓨터공학실험2'
week: 'WEEK 07'
summary: "XOR 축약과 상위 자리 우선 비교를 시뮬레이션으로 검증한다."
updatedAt: 2026-12-03
---


## 짝수·홀수 패리티

`assign p_even = ^{a,b,c,d};`는 데이터의 1이 홀수 개일 때 1을 붙인다. 결과 전체의 XOR는 0이다. 홀수 패리티 생성은 `~^{a,b,c,d}`로 바꾸고 결과 전체 XOR는 1이다. PEC를 1=오류로 정의하면 짝수 검사는 `^{a,b,c,d,p}`, 홀수 검사는 `~^{a,b,c,d,p}`다.

### 송신 측 생성기

짝수 생성기는 네 비트를 XOR한다. 홀수 생성기는 같은 입력에 대해 그 결과를 반전한다. 생성기 출력 이름은 두 모듈에서 `p`다.

```verilog
module parity_generator (
    input wire a,
    input wire b,
    input wire c,
    input wire d,

    output wire p
);

    assign p = a ^ b ^ c ^ d;

endmodule

module odd_parity_generator (
    input wire a,
    input wire b,
    input wire c,
    input wire d,

    output wire p
);

    assign p = ~(a ^ b ^ c ^ d);

endmodule
```

### 수신 측 검사기

검사기는 받은 `p`까지 계산에 넣는다. 정상일 때 두 규격 모두 `pec=0`이 나온다.

```verilog
module parity_checker (
    input wire a,
    input wire b,
    input wire c,
    input wire d,
    input wire p,

    output wire pec
);

    assign pec = a ^ b ^ c ^ d ^ p;

endmodule

module odd_parity_checker (
    input wire a,
    input wire b,
    input wire c,
    input wire d,
    input wire p,

    output wire pec
);

    assign pec = ~(a ^ b ^ c ^ d ^ p);

endmodule
```

| 데이터 | 짝수 p | 데이터 | 짝수 p | 데이터 | 짝수 p | 데이터 | 짝수 p |
|---|---|---|---|---|---|---|---|
| 0000 | 0 | 0100 | 1 | 1000 | 1 | 1100 | 0 |
| 0001 | 1 | 0101 | 0 | 1001 | 0 | 1101 | 1 |
| 0010 | 1 | 0110 | 0 | 1010 | 0 | 1110 | 1 |
| 0011 | 0 | 0111 | 1 | 1011 | 1 | 1111 | 0 |

2비트가 함께 뒤집히면 패리티가 같아 오류를 놓칠 수 있다. 4변수 카르노맵에는 1이 서로 인접하지 않으므로 XOR 형태가 읽기 쉽다. 5입력 검사기를 맵으로 나타낼 때는 `p=0`과 `p=1` 두 4변수 층을 쓰고, 같은 칸의 출력이 반전하는 것을 확인한다.

## 2비트 무부호 비교

`A={a1,a2}`, `B={b1,b2}`이고 `a1,b1`이 MSB다. `e1=~(a1^b1)`과 `e2=~(a2^b2)`를 쓴다.

```verilog
module comparator2 (
    input wire a1,
    input wire a2,
    input wire b1,
    input wire b2,

    output wire f1,
    output wire f2,
    output wire f3
);

    wire e1, e2;

    assign e1 = ~(a1 ^ b1);
    assign e2 = ~(a2 ^ b2);

    assign f1 = (a1 & ~b1) | (e1 & a2 & ~b2);
    assign f2 = e1 & e2;
    assign f3 = (~a1 & b1) | (e1 & ~a2 & b2);

endmodule
```

| A＼B | 00 | 01 | 10 | 11 |
|---|---|---|---|---|
| 00 | EQ | LT | LT | LT |
| 01 | GT | EQ | LT | LT |
| 10 | GT | GT | EQ | LT |
| 11 | GT | GT | GT | EQ |

상위 자리가 다르면 하위 자리는 비교 결과에 영향을 주지 않는다. `10`과 `01`은 `f1,f2,f3=100`이다. `11`과 `11`은 `010`이다.

## TB·보드 확인

짝수 검사 TB는 받은 다섯 비트에서 1의 개수를 세고 2로 나눈 나머지를 기대값으로 쓴다. 각 비트를 `{2'b00,a}`처럼 3비트로 넓혀 합이 최대 5까지 보존되도록 한다.

예를 들어 `abcd=1101, p=1`이면 1이 네 개라 기대값은 `4 % 2 = 0`이다. `b` 한 비트가 뒤집혀 `abcd=1001`이 되면 기대값이 `3 % 2 = 1`로 바뀐다. TB는 입력을 바꾸고 `#1` 뒤에 `pec`를 이 값과 비교한다. 이어 `#9`를 기다리므로 한 입력 조합은 총 10 ns 동안 유지된다.

```verilog
`timescale 1ns/1ps
module parity_checker_tb;
reg a, b, c, d, p;
wire pec;
integer i;
integer errors;
reg expected;
parity_checker dut (.a(a), .b(b), .c(c), .d(d), .p(p), .pec(pec));
initial begin
    errors = 0;
    for (i = 0; i < 32; i = i + 1) begin
        {a, b, c, d, p} = i;
        #1;
        expected = ({2'b00, a} + {2'b00, b} + {2'b00, c} + {2'b00, d} + {2'b00, p}) % 2;
        if (pec !== expected) begin
            $display("FAIL parity_checker input=%b actual=%b expected=%b", {a, b, c, d, p}, pec, expected);
            errors = errors + 1;
        end
        #9;
    end
    if (errors == 0) $display("PASS parity_checker: 32 cases");
    else $display("FAILED parity_checker: %0d errors", errors);
    $finish;
end
endmodule
```

4개 입력을 8:4:2:1의 시간 비율로 토글하거나 루프로 16조합을 만든다. 이진 카운트에서 MSB가 가장 천천히 바뀐다. 검사기의 `p`까지 포함해 32조합을 확인하고, 실제 보드에서는 `1101`에 `p`를 0과 1로 바꿔 오류 LED가 토글하는지 본다. 비교기 TB는 두 값을 독립 순회하며 각 비교 연산과 대조한다.

비교기의 TB에서도 논리식을 그대로 반복하는 대신 두 입력을 `>`, `==`, `<`로 직접 비교한다.

```verilog
`timescale 1ns/1ps
module comparator2_tb;
reg a1, a2, b1, b2;
wire f1, f2, f3;
integer i;
integer errors;
reg [2:0] expected;
comparator2 dut (.a1(a1), .a2(a2), .b1(b1), .b2(b2), .f1(f1), .f2(f2), .f3(f3));
initial begin
    errors = 0;
    for (i = 0; i < 16; i = i + 1) begin
        {a1, a2, b1, b2} = i;
        #1;
        expected = ({a1,a2} > {b1,b2}) ? 3'b100 : (({a1,a2} == {b1,b2}) ? 3'b010 : 3'b001);
        if ({f1,f2,f3} !== expected) begin
            $display("FAIL comparator2 input=%b actual=%b expected=%b", {a1, a2, b1, b2}, {f1,f2,f3}, expected);
            errors = errors + 1;
        end
        #9;
    end
    if (errors == 0) $display("PASS comparator2: 16 cases");
    else $display("FAILED comparator2: %0d errors", errors);
    $finish;
end
endmodule
```

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w07.html)
