---
title: "2비트 이진 계수기와 8421·2421 십진 계수기"
course: "컴퓨터공학실험2"
week: "NOTE 03"
summary: "12주차 · 같은 숫자를 다른 상태 부호로 표현하고 유지, 올림, 미사용 상태 복구를 에지 전후로 확인한다."
updatedAt: 2026-12-22
---

## 상태도를 RTL로 바꾸기

2비트 계수기 `counter2`는 입력 x가 0이면 현재 상태 Q를 유지하고, 1이면 한 단계 증가한다. 11에서 00으로 넘어갈 때만 출력 z가 1이다. 표의 각 칸은 다음 상태 Q⁺와 현재 출력 z를 순서대로 나타낸다.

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

### 2421 계수기

10진수 4의 코드 `0100`에 해당하는 다음 상태를 `1011`로 지정한다. 롤오버 조건도 2421의 9인 `1111`에 맞춘다.

```verilog
// decade2421의 상태 갱신 부분
always @(posedge CLK) begin
    if (Reset) Q <= 4'b0000;
    else if (Q > 4'b0100 && Q < 4'b1011) Q <= 4'b0000;
    else if (x) Q <= next_state[Q];
    else Q <= Q;
end
```

`[3:0]`은 항목의 폭, `[0:15]`는 배열 인덱스다. 작업본에서 8421의 잘못된 10~15, 2421의 `0101~1010`은 다음 에지에 0으로 복구한다. 리셋은 `always @(posedge CLK)` 안에만 있으므로 동기식이다. 이전 게이트 방식은 상태 비트를 식으로 직접 구현했다. 두 버전을 비교할 때는 정상 순환 외에 무효 상태 처리도 확인한다.

`next_state[Q]`의 인덱스는 현재 비트 패턴을 이진수로 읽은 값이다. 2421에서 10진수 5를 뜻하는 `Q=1011`은 이진수로 11이므로 `next_state[11]`을 읽는다. 그 항목에 들어 있는 `1100`은 2421의 6이다.

## 미사용 상태의 복구 우선순위

상태 갱신 블록의 조건은 위에서부터 읽는다. 리셋이 가장 먼저이고 그다음이 미사용 상태 검사다. 그 아래에서야 x를 검사한다. 따라서 정상 상태에서의 유지 조건을 모든 비트 패턴에 적용하면 안 된다.

| 현재 Q | x | 8421의 다음 Q | 2421의 다음 Q |
|---|---:|---|---|
| 0100 | 1 | 0101 | 1011 |
| 0101 | 0 | 0101 | 0000 |
| 1001 | 1 | 0000 | 0000 |
| 1111 | 0 | 0000 | 1111 |

1001에서 x가 1이면 두 구현의 다음 상태는 같아도 8421만 정상적인 십진 올림이다. 2421의 1001은 유효한 숫자가 아니므로 z가 0이다. 복구와 올림을 구별하려면 상태 출력 외에 z도 함께 기록한다.

## 파형 읽기와 보드 실험

Reset=1인 에지를 한 번 준 뒤 x=0의 유지와 x=1의 순환을 확인한다. 2421에서 특히 0100→1011과 1111→0000을 본다.

### 에지 전과 후를 나눠 보는 TB

세 DUT를 같은 클록에 연결한다. `x`를 먼저 1로 두고 `z`를 읽은 뒤, 상승 에지 후에는 다음 상태를 검사한다. 반복 마지막에 `x=0`인 에지를 추가해 유지도 검사한다.

하강 에지에서 x를 준비하고 1 ns 뒤 z를 읽는다. 이어지는 상승 에지에서 다시 1 ns를 기다린 뒤 갱신된 Q를 읽는다.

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

<details>
<summary>확인 문제 · 2비트 Q=11, x=1, Reset=0일 때 상승 에지 양쪽의 Q와 z는?</summary>

직전은 11과 1, 직후는 00과 0이다. 입력 x가 그대로여도 상태가 바뀌면 조합 출력이 달라진다. 마지막 상태에서 x를 0으로 바꾸면 Q는 11에 머물고 z도 0이다.

</details>

관련 원리 · [리플 카운터와 동기 카운터](/archive/digital-logic/06-counters/binary-counters)
