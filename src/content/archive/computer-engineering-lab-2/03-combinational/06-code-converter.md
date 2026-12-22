---
title: "1비트 가감산기와 8421 BCD → 2421 코드 변환"
course: "컴퓨터공학실험2"
week: "NOTE 01"
summary: "6주차 · 자리올림과 빌림을 구분하고 2421 출력 네 비트를 각각 NAND와 NOR로 구현해 유효한 열 개 입력에서 대조한다."
updatedAt: 2026-12-22
---

한 자리에서 1+1은 합이 0이고 올림이 1이다. 같은 두 입력으로 1−1을 계산하면 차도 0이지만 빌림은 없다. 결과 비트만 비교하면 두 회로를 구별할 수 없다. 코드 변환에서도 네 출력 비트가 각각 어떤 조건에서 켜지는지 따로 본다.

## 가산기와 감산기

| 회로 | 결과식 | 자리올림 또는 빌림 |
|---|---|---|
| Half Adder | `s=a^b` | `c=a&b` |
| Full Adder | `p=a^b; s=p^cin;` | `cout=(a&b) \| (p&cin)` |
| Half Subtractor | `d=a^b` | `b_out=~a&b` |
| Full Subtractor | `p=a^b; d=p^bin;` | `b_out=(~a&b) \| (~p&bin)` |

두 모듈은 결과 비트를 XOR로 구한다. 반가산기의 자리올림은 두 입력이 모두 1일 때, 반감산기의 빌림은 `0-1`일 때 켜진다.

전가산기와 전감산기는 이전 자리의 `cin` 또는 `bin`까지 받는다.

```verilog
// full_adder 내부
assign ab = a ^ b;
assign s = ab ^ cin;
assign cout = (a & b) | (ab & cin);

// full_subtractor 내부 (ab = a ^ b)
assign d = ab ^ bin;
assign bout = (~a & b) | (~ab & bin);
```

| A B I | Sum, Carry | Diff, Borrow |
|---|---|---|
| 000 | 00 | 00 |
| 001 | 10 | 11 |
| 010 | 10 | 11 |
| 011 | 01 | 01 |
| 100 | 10 | 10 |
| 101 | 01 | 00 |
| 110 | 01 | 00 |
| 111 | 11 | 11 |

I는 가산 때 `cin`, 감산 때 `bin`이다. 반가산·반감산은 I=0인 네 행으로 확인한다. TB에서는 `{a,b,cin}` 또는 `{a,b,bin}`을 0부터 7까지 바꾼다. 감산은 결과의 비트와 음수 발생 여부를 각각 검사한다. 예를 들어 `0-1-1=-2`이면 한 비트 차는 0이고 빌림은 1이다.

출력은 {자리올림, 합} 순으로 두 비트를 함께 검사한다.

```verilog
// 입력 a, b, cin을 바꾼 뒤
#1;
if ({cout,s} !== ({1'b0,a} + {1'b0,b} + cin))
    $fatal(1, "adder mismatch");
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

[경계 묶기와 무관항](/archive/computer-engineering-lab-2/logic-minimization/dont-care)의 첫 번째 사양을 적용한다. 첫 출력은 y[3]이다.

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

`case`가 기대값을 만들고 `if (i<10 && …)`에서 두 출력을 함께 검사한다. 입력 10~15도 파형에서 관찰할 수 있지만 출력 일치 검사에 포함되지 않는다.


## 보드에서 0101 검증

`bcd2421.xdc`에서는 DIP0이 최상위 입력 `a`, LED0이 최상위 출력 `y[3]`이다. `0101`을 만들려면 DIP1과 DIP3을 켜고, LED0부터 읽으면 `1011`이 된다.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w06.html)

<details>
<summary>확인 문제 · 2421의 0100을 모두 반전하면 어느 숫자인가?</summary>

0100은 4이고 1011은 5다. 표에서 0과 9, 1과 8 등 합이 9인 쌍을 비교하면 서로의 비트 반전이다. 이 코드표의 자기보수 성질을 이용하면 다섯 쌍의 행을 빠르게 검산할 수 있다.

</details>
