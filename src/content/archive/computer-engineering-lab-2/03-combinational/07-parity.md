---
title: "짝수·홀수 패리티 검사기와 2비트 크기 비교기"
course: "컴퓨터공학실험2"
week: "NOTE 02"
summary: "7주차 · 한 비트 오류와 두 비트 오류를 비교하고, 상위 비트가 같을 때만 하위 비트를 비교하는 회로를 설계한다."
updatedAt: 2026-12-22
---

## 짝수·홀수 패리티

짝수 방식은 패리티를 포함한 1의 총개수를 짝수로, 홀수 방식은 홀수로 맞춘다. 검사 출력은 1일 때 오류다.

### 송신 측 생성기

짝수 생성기는 네 비트를 XOR한다. 홀수 생성기는 같은 입력에 대해 그 결과를 반전한다. 원본 생성기는 각각 p, 검사기는 pec를 출력으로 쓴다. 아래에서는 두 방식을 구별하려고 이름을 나누었다.

```verilog
// 별도 생성기 두 개의 출력식
assign p_even = ^{a,b,c,d};
assign p_odd  = ~^{a,b,c,d};
```

### 수신 측 검사기

검사기는 받은 `p`까지 계산에 넣는다. 정상일 때 두 규격 모두 `pec=0`이 나온다.

```verilog
assign err_even = ^{a,b,c,d,p};
assign err_odd  = ~^{a,b,c,d,p};
```

2비트가 함께 뒤집히면 패리티가 같아 오류를 놓칠 수 있다. 4변수 카르노맵에는 1이 서로 인접하지 않으므로 XOR 형태가 읽기 쉽다. 5입력 검사기를 맵으로 나타낼 때는 `p=0`과 `p=1` 두 4변수 층을 쓰고, 같은 칸의 출력이 반전하는 것을 확인한다.

송신 데이터 `1101`에는 1이 세 개이므로 짝수 패리티 비트 p는 1이다. 전송 중 데이터 비트가 바뀌었을 때 검사 결과는 다음과 같다.

| 수신 데이터와 p | 바뀐 비트 수 | 1의 개수 | 짝수 검사 pec |
|---|---:|---:|---:|
| 1101 / 1 | 0 | 4 | 0 |
| 1001 / 1 | 1 | 3 | 1 |
| 1000 / 1 | 2 | 2 | 0 |

두 번째 행에서 오류가 드러나도 어느 위치가 뒤집혔는지는 알 수 없다. 패리티를 포함한 다섯 위치 중 어디서든 한 번만 뒤집히면 검사 결과가 똑같이 1이기 때문이다.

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

생성기는 16조합, p까지 받는 검사기는 32조합을 검사한다. 보드에서는 데이터 1101을 고정하고 p를 바꿔 오류 LED의 변화를 본다.

비교기의 TB에서도 논리식을 그대로 반복하는 대신 두 입력을 `>`, `==`, `<`로 직접 비교한다.

```verilog
expected = ({a1,a2} > {b1,b2}) ? 3'b100 :
           ({a1,a2} == {b1,b2}) ? 3'b010 : 3'b001;
if ({f1,f2,f3} !== expected)
    $fatal(1, "comparison mismatch");
```

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w07.html)

<details>
<summary>확인 문제 · 비교기 상위 자리가 같을 때 필요한 신호는?</summary>

상위 두 비트의 XNOR가 1인 경우에만 하위 자리의 대소 판정을 사용한다. 예를 들어 10과 11에서는 상위가 같고 하위가 0과 1이므로 LT다. 10과 01에서는 상위에서 이미 GT가 결정된다.

</details>

관련 원리 · [오류 검출과 해밍 코드](/archive/digital-logic/01-number-codes/hamming-code), [크기 비교기](/archive/digital-logic/04-combinational/comparator)
