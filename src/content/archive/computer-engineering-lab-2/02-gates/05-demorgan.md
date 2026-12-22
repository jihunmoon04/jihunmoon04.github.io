---
title: "드모르간 법칙을 이용한 등가 회로 검증과 1비트 비교기"
course: "컴퓨터공학실험2"
week: "NOTE 04"
summary: "5주차 · 괄호 바깥의 반전을 입력 쪽으로 옮기고, 두 구현의 XOR가 항상 0인지 검사한다."
updatedAt: 2026-12-22
---

두 회로가 같은 진리표를 갖는지 확인하는 방법은 출력 두 개를 XOR에 넣는 것이다. 입력 한 줄에서라도 결과가 1이면 두 식은 다르다. 이 원리는 마지막의 1비트 비교기에서도 그대로 쓰인다.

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

ABC를 000~111 순으로 바꾸면 1·2번 출력은 `1,0,1,0,1,0,0,0`, 3·4번은 `1,1,1,0,1,0,1,0`이다.

두 식이 같아지는 과정을 괄호 바깥의 반전부터 따라간다.

```verilog
assign y_1 = ((~a) | (~b)) & (~c);
assign y_2 = ~((a & b) | c);
assign y_3 = ((~a) & (~b)) | (~c);
assign y_4 = ~((a | b) & c);
```

다음 검사에서 `y_a`, `y_b`, `y_nor`는 모두 `1,0,0,0`이다. `#10`씩 간격을 둬 네 입력에 해당하는 출력을 읽는다.

```verilog
// tb_demorgan1의 입력 자극을 반복문으로 확장
for (i = 0; i < 4; i = i + 1) begin
    {a,b} = i;
    #10;
    if ((y_a ^ y_b) !== 1'b0 || y_a !== y_nor)
        $fatal(1, "De Morgan mismatch");
end
```

**같은 식끼리 비교하는 법.** `ABC=110`을 주면 Boolean 1번은 `(~1|~1)&~0=0`, 2번은 `~((1&1)|0)=0`이다. 같은 입력에서 3·4번은 둘 다 1이다. 파형을 볼 때는 같은 시점의 `y_1`과 `y_2`를 한 쌍으로, `y_3`과 `y_4`를 한 쌍으로 읽는다.

## 흡수 법칙과 반전 범위

`A + AB = A(1+B) = A`에서 A가 이미 1인 행은 AB가 추가로 덮어도 출력이 바뀌지 않는다. 또 `A + A′B = (A+A′)(A+B) = A+B`다. 반전을 먼저 괄호 안으로 옮기고 중복되는 항을 찾으면 게이트 수를 줄이기 쉽다. 카르노맵에서 큰 묶음이 작은 묶음을 포함하는 경우와 연결된다.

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

<details>
<summary>확인 문제 · 세 입력 NAND를 OR와 반전만으로 나타내면?</summary>

`~a | ~b | ~c`다. 101을 넣으면 가운데 항만 1이다. 반전 하나를 빼고 같은 입력을 주면 반례가 되는지도 확인해 보자.

</details>

[5주차 두 법칙·부울 함수·비교기 코드](/archive/computer-engineering-lab-2/05-final/code/w05.html)
