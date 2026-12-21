---
title: "2비트·8421·2421 계수기"
course: '컴퓨터공학실험2'
week: 'WEEK 12'
summary: "상태도에서 다음 상태 표와 x/z 출력을 읽고 리셋과 순환을 검사한다."
updatedAt: 2026-12-03
---


## 상태도를 RTL로 바꾸기

현재 상태 `Q`와 입력 `x`로 다음 상태 `Q+` 및 출력 `z`를 정한다. 순차회로를 분석할 때는 FF 입력의 논리식 → FF 특성으로 다음 상태식 → 상태표·상태도 순이다. 설계할 때는 반대로 요구 동작 → 상태표·상태도 → 상태 할당 → 다음 상태와 출력식 → Verilog·TB 순이다. D FF는 `D=Q+`이므로 다음 상태를 그대로 연결할 수 있다.

| 현재 상태 | x=0의 다음 상태 / z | x=1의 다음 상태 / z |
|---|---|---|
| 00 | 00 / 0 | 01 / 0 |
| 01 | 01 / 0 | 10 / 0 |
| 10 | 10 / 0 | 11 / 0 |
| 11 | 11 / 0 | 00 / 1 |

`z = !Reset && x && (Q == 2'b11)`이다. 현재값과 입력을 함께 보므로 Mealy 출력이다. `11`에서 `x=1`인 에지 **직전에** `z=1`이고, 에지 직후 `Q=00`이 되면 `z=0`이다. 등록된 보드 표시 `z`는 버튼 STEP 때 이 롤오버를 저장하므로 핵심 RTL 파형과 관측 시간이 다르다.

`counter2.v`의 배열은 위 상태표의 `x=1` 열을 그대로 담는다. `x=0`일 때는 `Q`를 유지한다. `z`는 배열에서 고르는 상태값과 별개로 현재 상태를 검사하는 출력이다.

```verilog
`timescale 1ns / 1ps

module counter2 (
    input wire CLK, Reset, x,
    output reg [1:0] Q,
    output wire z
);
    wire [1:0] next_state [0:3];

    assign next_state[ 0] = 2'b01;
    assign next_state[ 1] = 2'b10;
    assign next_state[ 2] = 2'b11;
    assign next_state[ 3] = 2'b00;

    assign z = !Reset && x && (Q == 2'b11);

    always @(posedge CLK) begin
        if (Reset) begin
            Q <= 2'b00;
        end else if (x) begin
            Q <= next_state[Q];
        end else begin
            Q <= Q;
        end
    end
endmodule
```

## 10진 두 방식

| 10진 상태 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|---|
| 8421 | 0000 | 0001 | 0010 | 0011 | 0100 | 0101 | 0110 | 0111 | 1000 | 1001 |
| 2421 | 0000 | 0001 | 0010 | 0011 | 0100 | 1011 | 1100 | 1101 | 1110 | 1111 |

유효 상태의 `x=0`은 유지, `x=1`은 다음 숫자로 가며 9에서 0으로 돌아간다. 8421의 끝값은 `1001`, 2421의 끝값은 `1111`이다. 2421에서 `Q+1`만 쓰면 4에서 잘못된 `0101`로 가므로 표나 명시적 논리식을 쓴다.

### 8421 계수기

배열에는 0~9에 대응하는 열 개의 다음 상태만 있다. 현재 상태가 9보다 크면 배열을 읽기 전에 0으로 복구한다.

```verilog
`timescale 1ns / 1ps

module decade8421 (
    input wire CLK, Reset, x,
    output reg [3:0] Q,
    output wire z
);
    wire [3:0] next_state [0:9];

    assign next_state[ 0] = 4'b0001;
    assign next_state[ 1] = 4'b0010;
    assign next_state[ 2] = 4'b0011;
    assign next_state[ 3] = 4'b0100;
    assign next_state[ 4] = 4'b0101;
    assign next_state[ 5] = 4'b0110;
    assign next_state[ 6] = 4'b0111;
    assign next_state[ 7] = 4'b1000;
    assign next_state[ 8] = 4'b1001;
    assign next_state[ 9] = 4'b0000;

    assign z = !Reset && x && (Q == 4'b1001);

    always @(posedge CLK) begin
        if (Reset) begin
            Q <= 4'b0000;
        end else if (Q > 4'b1001) begin
            Q <= 4'b0000;
        end else if (x) begin
            Q <= next_state[Q];
        end else begin
            Q <= Q;
        end
    end
endmodule
```

### 2421 계수기

10진수 4의 코드 `0100`에 해당하는 다음 상태를 `1011`로 지정한다. 롤오버 조건도 2421의 9인 `1111`에 맞춘다.

```verilog
`timescale 1ns / 1ps

module decade2421 (
    input wire CLK, Reset, x,
    output reg [3:0] Q,
    output wire z
);
    wire [3:0] next_state [0:15];

    assign next_state[ 0] = 4'b0001;
    assign next_state[ 1] = 4'b0010;
    assign next_state[ 2] = 4'b0011;
    assign next_state[ 3] = 4'b0100;
    assign next_state[ 4] = 4'b1011;
    assign next_state[ 5] = 4'b0000;
    assign next_state[ 6] = 4'b0000;
    assign next_state[ 7] = 4'b0000;
    assign next_state[ 8] = 4'b0000;
    assign next_state[ 9] = 4'b0000;
    assign next_state[10] = 4'b0000;
    assign next_state[11] = 4'b1100;
    assign next_state[12] = 4'b1101;
    assign next_state[13] = 4'b1110;
    assign next_state[14] = 4'b1111;
    assign next_state[15] = 4'b0000;

    assign z = !Reset && x && (Q == 4'b1111);

    always @(posedge CLK) begin
        if (Reset) begin
            Q <= 4'b0000;
        end else if (Q > 4'b0100 && Q < 4'b1011) begin
            Q <= 4'b0000;
        end else if (x) begin
            Q <= next_state[Q];
        end else begin
            Q <= Q;
        end
    end
endmodule
```

`[3:0]`은 항목의 폭, `[0:15]`는 배열 인덱스다. 작업본에서 8421의 잘못된 10~15, 2421의 `0101~1010`은 다음 에지에 0으로 복구한다. 리셋은 `always @(posedge CLK)` 안에만 있으므로 동기식이다. 이전 게이트 방식은 상태 비트를 식으로 직접 구현했다. 두 버전을 비교할 때는 정상 순환 외에 무효 상태 처리도 확인한다.

`next_state[Q]`의 인덱스는 현재 비트 패턴을 이진수로 읽은 값이다. 2421에서 10진수 5를 뜻하는 `Q=1011`은 이진수로 11이므로 `next_state[11]`을 읽는다. 그 항목에 들어 있는 `1100`은 2421의 6이다.

## 파형 읽기와 보드 실험

TB에서 `Reset=1`인 에지를 한 번 만들고, `x=0`으로 유지되는지 확인한 다음 4 또는 10개의 유효 에지를 준다. `z`는 마지막 상태에서 에지 전 값을, `Q`는 에지 이후 값을 읽는다. 2421에서 특히 `0100→1011`과 `1111→0000`을 확인한다. 보드 래퍼에서는 시스템 클록과 STEP 펄스로 한 번씩 진행하고 Q 비트별 LED와 롤오버 LED를 검증한다.

### 에지 전과 후를 나눠 보는 TB

세 DUT를 같은 클록에 연결한다. `x`를 먼저 1로 두고 `z`를 읽은 뒤, 상승 에지 후에는 다음 상태를 검사한다. 반복 마지막에 `x=0`인 에지를 추가해 유지도 검사한다.

예를 들어 2비트 계수기가 `Q=11`일 때, TB는 하강 에지에서 `x=1`을 주고 `#1` 뒤 `z=1`을 검사한다. 이때 아직 다음 상승 에지 전이라 `Q=11`이다. 상승 에지 뒤 `#1`이 지나면 `Q=00`이어야 한다. 그때 조합식은 바뀐 `Q`를 보므로 `z`도 0으로 내려간다.

```verilog
`timescale 1ns/1ps
module counter_check_tb;
    reg clk=0, reset=1, x=0;
    wire [1:0] q2;
    wire [3:0] q8421,q2421;
    wire z2,z8421,z2421;
    integer i;
    reg [3:0] decimal, weighted;
    always #5 clk=~clk;
    counter2 c2(clk,reset,x,q2,z2);
    decade8421 c8(clk,reset,x,q8421,z8421);
    decade2421 c4(clk,reset,x,q2421,z2421);

    initial begin
        @(posedge clk); #1;
        if ({q2,q8421,q2421} !== 10'b0) $fatal(1,"reset");
        for (i=0; i<20; i=i+1) begin
            @(negedge clk);
            reset=0; x=1;
            #1;
            if (z2 !== (i%4==3) || z8421 !== (i%10==9) || z2421 !== (i%10==9))
                $fatal(1,"pre-edge rollover %0d",i);
            @(posedge clk); #1;
            decimal=(i+1)%10;
            weighted=decimal<5 ? decimal : decimal+4'd6;
            if (q2 !== (i[1:0]+2'd1) || q8421 !== decimal || q2421 !== weighted)
                $fatal(1,"next state %0d",i);
            @(negedge clk); x=0;
            @(posedge clk); #1;
            if (q2 !== (i[1:0]+2'd1) || q8421 !== decimal ||
                q2421 !== weighted || {z2,z8421,z2421} !== 3'b0)
                $fatal(1,"hold %0d",i);
        end
        $display("PASS counter_check_tb");
        $finish;
    end
endmodule
```

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w12.html)
