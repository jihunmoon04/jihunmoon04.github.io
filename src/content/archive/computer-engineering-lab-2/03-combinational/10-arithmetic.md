---
title: "4비트 가산기·감산기와 BCD 보정 회로"
course: "컴퓨터공학실험2"
week: "NOTE 05"
summary: "10주차 · 자리올림과 빌림을 추적하고, 9+7에서 두 번째 가산기의 캐리가 0이어도 십진 올림이 1인 이유를 검산한다."
updatedAt: 2026-12-22
---

9+7을 네 비트로 더하면 하위 네 비트가 모두 0이다. 첫 캐리를 버리면 결과를 0으로 오인한다. 그렇다고 마지막 가산기의 캐리를 십의 자리에 그대로 써도 틀린다. 먼저 두 가산기가 각자 무엇을 계산하는지 나눈다.

## 1비트 모듈 네 개를 연결

4비트 병렬 가산기는 A와 B의 각 자리를 병렬로 받지만 내부 자리올림은 LSB에서 MSB로 전달된다. `FA0`의 자리올림 출력 `C1`이 `FA1`의 입력이다. 감산기는 같은 방식으로 빌림을 전달한다. 포트 이름과 대소문자는 해당 프로젝트의 `full_adder`, `full_subtractor`와 일치해야 한다.

### 4비트 가산기

`adder4`가 인스턴스화하는 `full_adder`는 6주차와 같은 원리로 동작한다. 이 실습의 연결에 사용한 두 모듈을 아래 순서로 읽는다. `Cin`은 `FA0`으로 들어가고 마지막 캐리는 `C4`로 나온다.

```verilog
`timescale 1ns / 1ps

module full_adder (
    input wire A, B, Cin,
    output wire S, Cout
);
    assign S = A ^ B ^ Cin;
    assign Cout = (A & B) | ((A ^ B) & Cin);
endmodule

`timescale 1ns / 1ps

module adder4 (
    input wire [3:0] A, B,
    input wire Cin,
    output wire [3:0] S,
    output wire C4
);
    wire C1, C2, C3;

    full_adder FA0 (.A(A[0]), .B(B[0]), .Cin(Cin), .S(S[0]), .Cout(C1));
    full_adder FA1 (.A(A[1]), .B(B[1]), .Cin(C1),  .S(S[1]), .Cout(C2));
    full_adder FA2 (.A(A[2]), .B(B[2]), .Cin(C2),  .S(S[2]), .Cout(C3));
    full_adder FA3 (.A(A[3]), .B(B[3]), .Cin(C3),  .S(S[3]), .Cout(C4));
endmodule
```

**15+1의 자리올림 따라가기.** `A=1111, B=0001, Cin=0`이면 `FA0`이 `1+1+0`을 계산해 `S[0]=0, C1=1`을 낸다. `FA1`은 `1+0+C1=2`라 `S[1]=0, C2=1`을 낸다. 위 두 자리에도 캐리가 이어져 결과는 `{C4,S}=1_0000`이다. `S` 네 비트와 `C4`를 함께 읽어야 16을 확인할 수 있다.

### 4비트 감산기

감산에서는 `bin→b1→b2→b3→b4` 순으로 빌림을 넘긴다. `D[0]`은 가장 먼저, `D[3]`은 마지막 단에서 나온다.

```verilog
// full_subtractor의 한 자리
assign D = A ^ B ^ bin;
assign bout = (~A & B) | (~(A ^ B) & bin);
```

| 입력 | 4비트 결과 | 밖으로 나온 비트 |
|---|---|---|
| 15+1+0 | 0000 | carry=1 |
| 7+8+0 | 1111 | carry=0 |
| 3−5−0 | 1110 | borrow=1 |
| 5−3−1 | 0001 | borrow=0 |

가산 TB는 `{carry,result}`를 5비트 기대합과 비교한다. 감산 TB는 `A-B-bin`의 하위 4비트와 `A < B+bin`을 따로 계산한다. 폭을 명시하거나 TB의 정수 변수를 써서 `15+1`이 비교식에서 4비트로 잘리지 않게 한다. 16×16×2=512조합으로 확인할 수 있다.

## BCD는 10이 되면 보정한다

첫 `adder4`의 출력은 `{K,S}`다. 원래 합이 10~19일 때 `Cout`을 1로 하고 하위 4비트에 `0110`을 더한다. `K=1`인 16~19도 조건에 포함한다.

```verilog
`timescale 1ns / 1ps

module bcd_adder (
    input wire [3:0] A, B,
    input wire Cin,
    output wire [3:0] Sum,
    output wire Cout
);
    wire [3:0] S;
    wire K;
    wire correction_carry;

    adder4 ADD1 (.A(A), .B(B), .Cin(Cin), .S(S), .C4(K));

    assign Cout = K | (S[3] & S[2]) | (S[3] & S[1]);

    // Correct by 0110 when the decimal sum is greater than 9.
    // Decimal Cout comes from the correction condition, not ADD2's carry.
    adder4 ADD2 (.A(S), .B({1'b0, Cout, Cout, 1'b0}),
                 .Cin(1'b0), .S(Sum), .C4(correction_carry));
endmodule
```

| 10진 원합 | 원래 `K S` | 보정 | 최종 `Cout Sum` |
|---|---|---|---|
| 9 | 0 1001 | 0000 | 0 1001 |
| 10 | 0 1010 | 0110 | 1 0000 |
| 15 | 0 1111 | 0110 | 1 0101 |
| 16 | 1 0000 | 0110 | 1 0110 |
| 19 | 1 0011 | 0110 | 1 1001 |

![두 가산기 사이에서 원합과 보정 신호가 어떻게 달라지는지 9, 10, 15, 16, 19를 선택해 비교한다.](./figures/bcd.html)

### 6을 더하는 이유

4비트 한 자리의 이진 순환 길이는 16이고 십진 한 자리는 10에서 돌아간다. 합 t가 10~19일 때 일의 자리는 t−10이다. 하위 네 비트만 남기면 t+6과 t−10의 차이가 정확히 16이어서 같은 결과를 준다. K가 0이면 S가 1010~1111일 때만 보정한다. 이 구간에서 S[3]은 반드시 1이고 S[2]와 S[1] 중 적어도 하나가 1이다.

**합이 16에서 보정이 필요한 이유.** `A=1001, B=0111, Cin=0`이면 첫 가산기가 16을 `K=1, S=0000`으로 내보낸다. `S`만 보면 0이지만 `K=1` 때문에 `Cout`이 1이 되고, 두 번째 가산기에 `0110`이 들어간다. 결과는 십의 자리 `1`과 일의 자리 `0110`이다.

`9+9+1=19`에서 두 번째 가산기의 캐리는 0이어도 10진 올림은 1이다. 입력은 각 자리 0~9와 `Cin`이라 유효 조합은 200개다. 기대 일의 자리는 `total % 10`, 기대 올림은 `total >= 10`이다. 보드 LED에서 carry와 result를 따로 읽고 9→10, 15→16 경계부터 확인한다.

## 세 회로를 한 테스트벤치에서 비교

`arithmetic_check_tb`는 같은 입력을 이진 가산기와 감산기, BCD 가산기에 준다. BCD는 두 피연산자가 모두 0~9일 때 검사하고, 이진 가산·감산은 전체 범위를 검사한다. 빌림의 기대값은 `total<0`으로 계산한다.

```verilog
// 4비트 a, b 및 carry_in을 순회하는 검사에서 발췌
total = i + j + k;
if ({carry_out,sum} !== total[4:0])
    $fatal(1, "sum mismatch");
total = i - j - k;
if (diff !== total[3:0] || borrow_out !== (total < 0))
    $fatal(1, "difference mismatch");
```

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w10.html)

<details>
<summary>확인 문제 · 5+5와 9+7은 어느 가산기에서 캐리가 발생할까?</summary>

5+5는 첫 합이 0/1010이고 6을 더할 때 캐리가 생긴다. 9+7은 첫 합부터 1/0000이어서 보정 단계에서는 캐리가 없다. 두 경우 모두 십진 올림 Cout은 1이다.

</details>
