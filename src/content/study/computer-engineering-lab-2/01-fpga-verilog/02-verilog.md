---
title: "Verilog 문법과 시뮬레이션"
course: '컴퓨터공학실험2'
week: 'WEEK 02'
summary: "모듈, 연산 폭, 이벤트와 할당을 읽고 테스트벤치를 작성한다."
updatedAt: 2026-12-03
---


## RTL 문법

`module 이름(포트); … endmodule` 안에서 포트를 선언하고 내부 연결과 동작을 기술한다. 연속 할당, 게이트, 하위 모듈, 여러 `always`는 병렬이다. 같은 `begin … end` 안의 절차형 문장은 순서대로 실행된다.

| 구문 | 코드에서 읽는 법 |
|---|---|
| `input wire a`, `output wire y` | 방향과 자료형이다. `assign`, 프리미티브 출력, 하위 모듈 출력으로 넷을 구동한다. |
| `reg d`, `output reg q` | 절차형 블록에서 값을 받는다. 조합 블록에서 모든 경로에 대입하면 래치가 필요 없다. |
| `wire [3:0] a`, `a[3:2]`, `a[0]` | 4비트 벡터, 상위 두 비트, LSB. `wire [3:0] next_state [0:15]`는 4비트 항목 16개다. |
| `parameter`, `localparam` | 외부 지정 가능한 상수와 내부 상수. `#(.STABLE_CYCLES(4))`는 파라미터 지정이다. |
| `integer`, `time`, `realtime`, `real` | 루프·정수, 시간값, 실수 시간, 실수 계산 등에 쓴다. |
| `and g(y,a,b);` · `inv dut(.a(aa),.y(y));` | 프리미티브는 출력이 먼저다. 이름 연결에서는 왼쪽이 DUT 포트다. |
| `function`, `task` | 함수는 값을 돌려준다. TB 태스크는 자극·지연·검사를 묶을 수 있다. |

`4'b1010`, `16'h32`, `4'd15`, `4'hf`는 각각 폭과 진법을 지정한다. `-8'd6`의 비트 패턴은 `11111010`이다. 부호 있는 계산은 `signed` 선언과 피연산자 확장을 확인한다. `x`는 미정, `z`는 고임피던스다. TB의 `!==`는 미정도 비교에 포함한다.

| 연산 | 강의 예제와 결과 |
|---|---|
| 비트 `~ & \| ^ ^~ ~^` | `1010`과 `1101`의 AND=`1000`, OR=`1111`, XOR=`0111`, XNOR=`1000`. `~1010`은 `0101`. `1010 & 10x1`은 `10x0`이다. 해당 자리에는 `1 & x = x`가 적용된다. |
| 축약 `&v`, `~&v`, `\|v`, `~\|v`, `^v`, `~^v` | 벡터를 1비트로 접는다. `^4'b1101`은 `1`이다. |
| 논리·관계·산술 | `! && \|\|`는 참/거짓, `< <= > >= == !=`는 비교, `+ - * / % **`는 산술이다. |
| 시프트 | 4비트 결과에서 `1101 >> 1`은 `0110`, `1101 << 2`는 `0100`. `>>>`는 부호 있는 왼쪽 피연산자일 때 부호를 채운다. |
| 삼항·결합·반복 | `sel ? d1 : d0`는 1일 때 `d1`. `{2'b00,2'b10}`은 `0010`, `{1'b1,2'b00,3'b110}`은 `100110`, `{1'b1,1'b0,1'b1}`은 `101`. `{4{1'b1}}`은 `1111`, `{{4{1'b1}},{2{2'b01}},2'b00}`은 `1111010100`. |

## 이벤트·지연·할당

| 구문 | 효과 |
|---|---|
| `assign y = ~a;` 또는 `wire y = ~a;` | 우변이 바뀌면 넷을 연속 구동한다. |
| `always @* begin y = d0; if (sel) y = d1; end` | 조합 RTL. 모든 경로에 대입해 이전 값의 유지가 의도치 않게 추론되는 것을 막는다. |
| `always @(posedge clk) q <= d;` | 상승 에지에서 우변을 읽고 NBA 단계에 갱신을 예약한다. `negedge`는 하강 에지다. |
| `initial begin … end` | 시뮬레이션에서 한 번 시작한다. 여러 블록은 서로 병렬이다. |
| `a = #10 expr;` / `#10 a = expr;` | 앞은 즉시 읽고 10단위 뒤 대입한다. 뒤는 10단위 뒤 읽고 대입한다. |
| `a <= #10 expr;` | 즉시 읽고 10단위 뒤 갱신을 예약한다. |
| `deassign` | 레거시 절차형 `assign`이 변수에 가한 구동을 해제한다. 모듈 수준 넷의 연속 할당과 적용 범위가 다르다. |

시간 지시어의 `1ns/1ps`에서 `#100`은 100ns, `#1.0055`는 1.006ns다. `10ns/1ns`의 `#1.55`는 16ns다. 초기 `a=0,b=1`에서 `a<=b; b<=a;`의 첫 에지 후 `1,0`이다. `a=b; b=a;`라면 첫 문장이 갱신한 `a`를 두 번째 문장이 읽어 `1,1`이 된다.

## NOT과 BUF의 설계 코드

두 설계 모두 입력 `a`가 한 비트다. `inv`는 `~`로 반전하고 `my_buf`는 그대로 전달한다. `input wire`와 `output wire`는 DUT의 포트이며, 이어지는 테스트벤치에서 포트명으로 연결한다.

```verilog
`timescale 1ns / 1ps

module inv (
    input wire a,
    output wire y
);

assign y = ~a;

endmodule

`timescale 1ns / 1ps

module my_buf(

    input wire a,
    output wire y

);

    assign y = a;

endmodule
```

## NOT 테스트벤치와 실행

`inv_tb.v`는 DUT인 `inv`에 `aa`를 주고 `y`를 관찰한다. `always`가 새 입력을 만들고 별도의 `initial`이 종료 시각을 정한다.

```verilog
`timescale 1ns/1ps
module inv_tb;
    reg aa;
    wire y;
    inv u_inv (.a(aa), .y(y));

    initial aa = 1'b0;
    always aa = #100 ~aa;

    initial begin
        #1000;
        $finish;
    end
endmodule
```

0~100ns에 `aa=0,y=1`, 100~200ns에 `aa=1,y=0`이다. 입력 반주기는 100ns, 주기는 200ns다. BUF는 아래처럼 `my_buf`를 DUT로 연결하고 `tb_a`와 `tb_y`가 같은지 본다. `buf.v`의 모듈명은 `my_buf`이고 `buf_tb.v`의 시뮬레이션 최상위는 `tb_my_buf`다.

```verilog
`timescale 1ns / 1ps

module tb_my_buf;

    reg tb_a;
    wire tb_y;

    my_buf u_my_buf (
        .a(tb_a),
        .y(tb_y)
    );

    initial tb_a = 1'b0;

    always tb_a = #100 ~tb_a;

    initial begin
        #1000;
        $finish;
    end

endmodule
```

TB는 포트 없이 DUT 입력을 `reg`, DUT 출력을 `wire`로 연결한다. 조합회로는 `for (i=0; i<16; i=i+1)`로 4비트 입력을 순회하고 `#1; if (y !== expected) $fatal(1,"mismatch");`로 검산한다. 순차회로는 `initial clk=0; always #5 clk=~clk;`로 10ns 주기를 만든다. `@(negedge clk)`에 자극을 주고 `@(posedge clk); #1;`로 갱신 후 값을 읽으면 레이스를 피할 수 있다. `$display`는 호출 순간, `$monitor`는 값이 바뀔 때 출력한다. `force/release`로 초기값을 만들어 준 파형은 실제 리셋 검증과 구별한다.

```text
xvlog inv.v inv_tb.v
xelab inv_tb -s inv_sim
xsim inv_sim -runall
```

순서대로 컴파일, 인스턴스 연결·스냅샷 생성, 실행이다. TB의 `#` 지연은 시뮬레이터 스케줄을 제어한다.

[2주차 RTL·TB와 문법 재현 예제](/study/computer-engineering-lab-2/05-final/code/w02.html)
