---
title: "드모르간·부울 함수·1비트 비교기"
course: '컴퓨터공학실험2'
week: 'WEEK 05'
summary: "서로 다른 식을 전체 입력에서 대조하고 보드에서 검증한다."
updatedAt: 2026-12-03
---


## 등가를 코드로 확인하기

부울 대수의 덧셈은 OR, 곱셈은 AND다. 결합·교환·분배·흡수·이중부정으로 식을 정리한다. 드모르간은 괄호 전체를 뒤집을 때 각 항도 뒤집고 연산을 바꾼다.

| 실험 | A안 | B안 |
|---|---|---|
| 제1법칙 | `~(a\|b)` | `~a & ~b` |
| 제2법칙 | `~(a&b)` | `~a \| ~b` |
| Boolean 1·2 | `(~a\|~b)&~c` | `~((a&b)\|c)` |
| Boolean 3·4 | `(~a&~b)\|~c` | `~((a\|b)&c)` |

`demorgan1.v`와 `demorgan2.v`는 식을 구현한 두 출력에 게이트 프리미티브 출력도 더한다. `nor(y_nor,a,b)`에서 첫 번째 포트가 출력이다.

```verilog
module demorgan1(

    input wire a,
    input wire b,
    output wire y_a,
    output wire y_b,
    output wire y_nor

);

    assign y_a = ~(a | b);
    assign y_b = (~a) & (~b);
    nor (y_nor, a, b);

endmodule

module demorgan2(

    input wire a,
    input wire b,
    output wire y_a,
    output wire y_b,
    output wire y_nand

);

    assign y_a = ~(a & b);
    assign y_b = (~a) | (~b);
    nand (y_nand, a, b);

endmodule
```

| AB | OR | AND | ~A | ~B | 두 NOR식 | 두 NAND식 |
|---|---|---|---|---|---|---|
| 00 | 0 | 0 | 1 | 1 | 1 | 1 |
| 01 | 1 | 0 | 1 | 0 | 0 | 1 |
| 10 | 1 | 0 | 0 | 1 | 0 | 1 |
| 11 | 1 | 1 | 0 | 0 | 0 | 0 |

입력 `ABC=000~111` 순서에서 1·2번 출력은 `1,0,1,0,1,0,0,0`, 3·4번은 `1,1,1,0,1,0,1,0`이다. TB의 모듈명 및 `y_1`~`y_4` 포트 이름을 확인한다. 어느 쌍이 등가인지 확인하려면 TB에 같은 자극을 넣고 `!==`로 비교한다.

부울 함수의 네 구현에서 1·2번이 같은 함수를 계산하고 3·4번이 같은 함수를 계산한다. 각 구현의 `assign` 문에서 괄호와 반전 위치를 따라간다.

```verilog
assign y_1 = ((~a) | (~b)) & (~c);
assign y_2 = ~((a & b) | c);
assign y_3 = ((~a) & (~b)) | (~c);
assign y_4 = ~((a | b) & c);
```

다음 TB의 기대 파형에서 `y_a`, `y_b`, `y_nor`는 모두 `1,0,0,0`이다. `#10`씩 간격을 둬 네 입력에 해당하는 출력을 읽는다.

```verilog
`timescale 1ns / 1ps

module tb_demorgan1;

    reg a;
    reg b;

    wire y_a;
    wire y_b;
    wire y_nor;

    demorgan1 uut (
        .a(a),
        .b(b),
        .y_a(y_a),
        .y_b(y_b),
        .y_nor(y_nor)
    );

    initial begin
        a = 0; b = 0;
        #10;
        a = 0; b = 1;
        #10;
        a = 1; b = 0;
        #10;
        a = 1; b = 1;
        #10;
        $finish;
    end

endmodule
```

**같은 식끼리 비교하는 법.** `ABC=110`을 주면 Boolean 1번은 `(~1|~1)&~0=0`, 2번은 `~((1&1)|0)=0`이다. 같은 입력에서 3·4번은 둘 다 1이다. 파형을 볼 때는 같은 시점의 `y_1`과 `y_2`를 한 쌍으로, `y_3`과 `y_4`를 한 쌍으로 읽는다.

## 비교기

| AB | EQ | NE | GT | LT |
|---|---|---|---|---|
| 00 | 1 | 0 | 0 | 0 |
| 01 | 0 | 1 | 0 | 1 |
| 10 | 0 | 1 | 1 | 0 |
| 11 | 1 | 0 | 0 | 0 |

`eq=~(a^b)`, `ne=a^b`, `gt=a&~b`, `lt=~a&b`다. 유효한 이진 입력에서는 EQ, GT, LT 중 하나만 1이다. 보드에서는 출력 별 LED를 지정하고 `01`에서 LT와 NE가 함께 켜지는지 확인한다. 일부 제출 모듈의 포트명은 위 설명용 이름과 다르므로 XDC와 맞춘다.

`comparator1.v`는 네 비교 결과를 각각 포트로 내보낸다. 부등을 표시하는 출력과 크고 작음을 표시하는 출력이 같은 행에서 함께 1이 될 수 있다.

```verilog
module comparator1(
    input  wire a,
    input  wire b,
    output wire eq,
    output wire neq,
    output wire gt,
    output wire lt
);

    assign eq  = ~(a ^ b);
    assign neq = a ^ b;
    assign gt  = a & (~b);
    assign lt  = (~a) & b;

endmodule
```

**연습** `~(a&b&c)`를 OR와 반전으로만 쓰면 `~a | ~b | ~c`다. 입력 `101`에서 1이어야 한다.

[5주차 두 법칙·부울 함수·비교기 코드](/archive/computer-engineering-lab-2/05-final/code/w05.html)
