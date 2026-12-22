---
title: "Verilog 조합·순차회로 코드 빈칸 24개"
course: "컴퓨터공학실험2"
week: "NOTE 03"
summary: "포트 연결, 비트 폭, 리셋, 시프트, 상태 전이를 일곱 코드 조각으로 확인한다. 권장 시간은 15분이다."
updatedAt: 2026-12-22
---

각 코드의 두 자리 번호가 빈칸이다. 한 자리 인덱스와 범위 표시는 실제 코드이므로 그대로 둔다. 문항은 각각 독립적이다. 먼저 종이에 답을 적고 해설에서 완성 코드와 대조한다.

## A. 4비트 가감산기와 짝수 패리티

m=0은 덧셈, m=1은 뺄셈이다. 03은 m을 네 번 반복하는 식 전체다. p는 결과 s의 패리티 비트다.

```verilog
module calc(input [3:0] a,b, input m,
            output [3:0] s, output cout,p);
    assign [01] = a + (b [02] [03]) + m;
    assign p = [04]s;
[05]
```

<details>
<summary>01~05번 정답과 완성 코드</summary>

01 **`{cout,s}`** · 02 **`^`** · 03 **`{4{m}}`** · 04 **`^`** · 05 **`endmodule`**

```verilog
module calc(input [3:0] a,b, input m,
            output [3:0] s, output cout,p);
    assign {cout,s} = a + (b ^ {4{m}}) + m;
    assign p = ^s;
endmodule
```

01은 캐리와 하위 합을 합친 5비트다. 02~03은 m=1일 때만 b를 비트별로 뒤집는다. 뒤의 +m으로 2의 보수를 완성한다. 04는 축약 XOR이고 05는 모듈을 닫는다. 3−5의 결과는 cout=0, s=1110, p=1이다. 이 방식의 뺄셈에서 cout=0은 빌림이 있다는 뜻이다. [관련 노트](/archive/computer-engineering-lab-2/02-gates/number-systems)

</details>

## B. 2:1 멀티플렉서의 조합 블록

sel이 1이면 b를 선택한다. 07은 이벤트 제어 전체, 09는 조건 연산자를 쓴 우변이다.

```verilog
module select2(input a,b,sel, output [06] y);
    always [07] begin
        y [08] [09];
    end
endmodule
```

<details>
<summary>06~09번 정답과 완성 코드</summary>

06 **`reg`** · 07 **`@*`** · 08 **`=`** · 09 **`sel ? b : a`**

```verilog
module select2(input a,b,sel, output reg y);
    always @* begin
        y = sel ? b : a;
    end
endmodule
```

06은 절차형 대입을 받는 변수다. 07로 입력 변화에 반응하고 08에서 블로킹 대입을 쓴다. 09의 두 갈래 모두 y에 값을 주므로 유지할 이전 출력이 없다. a=1, b=0, sel=0이면 y는 1이다. [관련 노트](/archive/computer-engineering-lab-2/03-combinational/09-decoder-mux)

</details>

## C. 전가산기 인스턴스의 캐리 연결

a, b, s는 4비트다. 하위 두 자리에 전가산기 fa를 연결한다. c1, c2는 각 자리의 출력 캐리다.

```verilog
[10] c1,c2;
fa u0(.a(a[0]), .b(b[0]), .cin(cin),
      .s(s[0]), .cout(c1));
fa u1(.a(a[1]), .b(b[1]), .cin([11]),
      .s([12]), .cout(c2));
```

<details>
<summary>10~12번 정답과 완성 코드</summary>

10 **`wire`** · 11 **`c1`** · 12 **`s[1]`**

```verilog
wire c1,c2;
fa u0(.a(a[0]), .b(b[0]), .cin(cin),
      .s(s[0]), .cout(c1));
fa u1(.a(a[1]), .b(b[1]), .cin(c1),
      .s(s[1]), .cout(c2));
```

10은 하위 모듈의 출력이 구동하는 연결선이다. 11은 0번 자리의 출력 캐리, 12는 1번 자리의 합이다. 같은 범위의 인스턴스 이름은 구별해야 한다. a의 하위 두 비트가 11, b가 01, cin=0이면 s의 하위 두 비트는 00이고 c2=1이다. [관련 노트](/archive/computer-engineering-lab-2/03-combinational/10-arithmetic)

</details>

## D. 비동기 리셋이 있는 8421 계수기

rst_n은 Low가 되자마자 초기화한다. 정상 범위 0~9에서 en이 1인 상승 에지에만 센다.

```verilog
always @(posedge clk or [13]) begin
    if ([14]) q <= 4'd0;
    else if (en) begin
        if (q == [15]) q <= 4'd0;
        else q [16] q + 4'd1;
    end
end
```

<details>
<summary>13~16번 정답과 완성 코드</summary>

13 **`negedge rst_n`** · 14 **`!rst_n`** · 15 **`4'd9`** · 16 **`<=`**

```verilog
always @(posedge clk or negedge rst_n) begin
    if (!rst_n) q <= 4'd0;
    else if (en) begin
        if (q == 4'd9) q <= 4'd0;
        else q <= q + 4'd1;
    end
end
```

13은 리셋이 활성화되는 하강 에지다. 14에서 낮은 레벨을 확인한다. 15는 0으로 돌아가기 직전의 값이다. 16으로 상태 갱신을 예약한다. 동기식 리셋으로 바꾸려면 리셋 이벤트를 목록에서 빼고 조건은 남긴다. [관련 노트](/archive/computer-engineering-lab-2/04-sequential/12-counter)

</details>

## E. 시프트 레지스터와 링·존슨 계수기

각 줄은 독립적인 클록 블록의 일부다. shift_q와 ring_q는 왼쪽, john_q는 오른쪽으로 움직인다. 일반 링은 0001에서 시작한다.

```verilog
shift_q <= [17];
if (rst) ring_q <= [18];
else     ring_q <= [19];
john_q <= {[20], john_q[3:1]};
```

<details>
<summary>17~20번 정답과 완성 코드</summary>

17 **`{shift_q[2:0], din}`** · 18 **`4'b0001`** · 19 **`{ring_q[2:0], ring_q[3]}`** · 20 **`~john_q[0]`**

```verilog
shift_q <= {shift_q[2:0], din};
if (rst) ring_q <= 4'b0001;
else     ring_q <= {ring_q[2:0], ring_q[3]};
john_q <= {~john_q[0], john_q[3:1]};
```

17은 하위 세 비트를 한 칸 올리고 din을 LSB에 붙인다. 18~19는 원핫 초기값을 정하고 밀려나가는 MSB를 LSB로 보낸다. 20은 밀려나갈 LSB를 반전한다. 원래 0000이면 첫 존슨 출력은 1000이다. [관련 노트](/archive/computer-engineering-lab-2/04-sequential/13-shift-register)

</details>

## F. JK와 T 플립플롭의 토글

한 비트 q와 tq를 각각 갱신한다. 21에는 j, k 순서의 결합식을 넣고 23에는 활성 High인 T 입력 t를 사용한다.

```verilog
case ([21])
    2'b00: q <= q;
    2'b01: q <= 1'b0;
    2'b10: q <= 1'b1;
    2'b11: q <= [22];
endcase
if ([23]) tq <= ~tq;
```

<details>
<summary>21~23번 정답과 완성 코드</summary>

21 **`{j,k}`** · 22 **`~q`** · 23 **`t`**

```verilog
case ({j,k})
    2'b00: q <= q;
    2'b01: q <= 1'b0;
    2'b10: q <= 1'b1;
    2'b11: q <= ~q;
endcase
if (t) tq <= ~tq;
```

21의 순서를 바꾸면 세트와 리셋이 뒤바뀐다. 22는 이전 q를 반전한다. 23의 t가 0이면 대입하지 않아 현재 tq를 유지한다. 클록 블록의 의도된 유지 동작이다. [관련 노트](/archive/computer-engineering-lab-2/04-sequential/ff-tables)

</details>

## G. 중첩형 1101 Mealy 검출기

S0은 일치 없음, S1은 1, S2는 11, S3은 110을 기억한다. 다음 상태 조합 논리의 마지막 분기를 완성한다.

```verilog
S3: begin
    z = x;
    nxt = x ? [24] : S0;
end
```

<details>
<summary>24번 정답과 완성 코드</summary>

24 **`S1`**

```verilog
S3: begin
    z = x;
    nxt = x ? S1 : S0;
end
```

24는 완성된 1101에서 마지막 1을 다시 사용하는 상태다. S0으로 복귀하면 1101101에서 뒤쪽 검출을 놓친다. 다른 상태의 z는 기본값 0을 주어야 한다. [관련 노트](/archive/computer-engineering-lab-2/fsm/detector-design)

</details>

## 완성 코드 실행과 검산

[일곱 예제와 자동 검사 테스트벤치](./code/practice.zip)를 풀고 두 파일이 있는 폴더에서 실행한다. 예제별 빈칸을 채운 모듈에는 검증용 클록과 초기화 조건을 덧붙였다.

```text
iverilog -g2012 -s practice_tb -o practice.vvp practice.sv practice_tb.sv
vvp practice.vvp
```

A~C는 입력 512개 조합, D~G는 64개 클록과 리셋을 검사한다. 출력이 다르면 멈춘 문제 문자와 입력 또는 클록 번호를 확인한다.
