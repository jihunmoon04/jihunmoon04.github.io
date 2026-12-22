---
title: "SR·D 래치와 에지 트리거 플립플롭의 저장 시점"
course: "컴퓨터공학실험2"
week: "NOTE 01"
summary: "11주차 · 입력 D를 클록이 높은 동안 바꿔 래치와 플립플롭을 구분하고 SR과 JK의 동작 차이를 확인한다."
updatedAt: 2026-12-22
---

## 어떤 순간에 저장되는가

| 실습 | 입력 | 업데이트 |
|---|---|---|
| RS 래치 | S,R,E | E=1에서 입력에 반응, E=0은 유지 |
| RS FF | S,R,CLK | 코드가 지정한 활성 에지에만 반응 |
| D 래치 | D,E | E=1이면 Q가 D를 따르고 E=0이면 유지 |
| D FF | D,CLK | 활성 에지에서 D를 읽고 유지 |
| JK FF | J,K,CLK | 활성 에지에 00 유지, 01 리셋, 10 세트, 11 토글 |

활성 에지는 기호의 버블과 RTL의 `posedge` 또는 `negedge`를 대조한다. JK의 11은 이전 Q의 반전이다.

## NOR·NAND 피드백

외부 `S,R`는 두 실습 모두 High 활성이고 `E`가 허용 신호다. NOR 코어에서는 게이트된 입력이 `S_g=S&E, R_g=R&E`이고 `Q=~(R_g|Q_bar), Q_bar=~(S_g|Q)`다. NAND 코어는 `S_n=~(S&E), R_n=~(R&E)`이며 내부 입력은 Low 활성이다.

두 구현은 외부 포트가 같다. 먼저 `gate_s`와 `gate_r`가 enable을 적용하고, `store_q`와 `store_q_bar`가 서로의 출력을 입력으로 사용한다. 프리미티브에서는 첫 번째 인수가 출력이다.

```verilog
`timescale 1ns / 1ps

module sr_latch_nor (
    input wire S, R, E,
    output wire Q, Q_bar
);
    wire S_g, R_g;

    and gate_s (S_g, S, E);
    and gate_r (R_g, R, E);
    nor store_q (Q, R_g, Q_bar);
    nor store_q_bar (Q_bar, S_g, Q);
endmodule

`timescale 1ns / 1ps

module sr_latch_nand (
    input wire S, R, E,
    output wire Q, Q_bar
);
    wire S_n, R_n;

    nand gate_s (S_n, S, E);
    nand gate_r (R_n, R, E);
    nand store_q (Q, S_n, Q_bar);
    nand store_q_bar (Q_bar, R_n, Q);
endmodule
```

| E | S R | NOR의 Q,Qbar | NAND의 Q,Qbar |
|---|---|---|---|
| 0 | 무관 | 이전 값 | 이전 값 |
| 1 | 00 | 이전 값 | 이전 값 |
| 1 | 01 | 0,1 | 0,1 |
| 1 | 10 | 1,0 | 1,0 |
| 1 | 11 | 0,0 (금지) | 1,1 (금지) |

금지 상태를 동시에 해제한 뒤의 저장값에 의존하면 안 된다. 피드백 구조의 초기 상태도 자극 전에는 X가 될 수 있다. 어떤 TB는 `force/release`로 초기 상태를 만든 후 동작을 본다. 실제 FPGA 합성에서는 의도된 게이트 피드백이 조합 루프로 검사될 수 있어 해당 실습 XDC 속성·넷과 구현 보고서를 함께 본다.

### RS 플립플롭의 두 저장 단계

`rs_ff.v`는 마스터와 슬레이브 두 단계로 저장한다. 첫 단계가 Low에서 열리고 둘째가 High에서 열리면, Low 동안 첫 단계가 입력을 따라가다가 상승에서 닫힌다. 동시에 둘째 단계가 그 값을 외부로 내보낸다. 두 단계의 활성 레벨을 맞바꾸면 하강 에지에 전달된다.

## D 래치와 D 플립플롭의 코드

```verilog
always @* begin
    if (E) Q_latch = D;
end

always @(posedge CLK) begin
    Q_ff <= D;
end
```

첫 패턴의 미할당은 **의도적인 유지**다. E가 열려 있을 때만 D를 따라간다. 두 번째 블록에서는 상승 에지 하나가 샘플 하나를 만든다.

![E와 CLK를 연결하고 7 ns에 D를 바꾸면 두 출력이 15 ns 직전까지 달라진다.](./figures/storage.html)

게이트 구현의 마스터는 CLK가 낮을 때 D를 전달한다. CLK가 올라가면 마스터가 닫히고 슬레이브가 그 값을 전달한다.

CLK가 High인 동안 D를 0으로 내리면 열린 래치만 바뀐다. 상승 직후의 값은 갱신이 끝난 뒤 읽는다.

| 자극(초기 Q=0) | D 래치(E=CLK) | 상승 에지 D FF |
|---|---|---|
| CLK 상승 직전 D=1, 상승 직후 값을 읽음 | 1 | 1 |
| CLK=1 중간에 D=0으로 바꿈 | 0 | 1 |
| CLK 하강, D=0 유지 | 0 | 1 |
| 다음 CLK 상승, D=0 | 0 | 0 |

### JK의 다음 상태

`D_next = (J & Q_bar) | (~K & Q)`이므로 J와 K가 모두 1일 때 다음 값은 Q_bar다. 리셋 없이 미정 상태에서 출발해 토글만 하면 이전 값이 정해지지 않아 X가 남는다. 먼저 세트나 리셋을 거쳐 기준값을 만든다.


## 테스트벤치에서 값이 바뀌는 시점 확인

```verilog
// 위 파형을 재현하는 자극. 두 Q는 미리 0으로 초기화한다.
initial begin
    D = 0;
    #2 D = 1;
    #5 D = 0;
    #13 $finish;
end
initial CLK = 0;
always #5 CLK = ~CLK;
```

D 플립플롭 실습의 TB는 `CLK`를 5ns마다 토글하고 `D`를 10ns마다 준다. 예를 들어 20ns에 `D=1`을 주면 뒤이은 25ns 상승에서 `Q=1`을 관찰할 수 있다. 위 표처럼 클록이 High인 중간에 D를 바꾸는 자극을 추가해 래치와 비교할 수도 있다.

RS/JK TB는 먼저 유효한 세트 또는 리셋을 주고, 클록이 움직이지 않는 구간에서 입력을 바꾼 뒤 출력을 비교한다. 래치 실험은 enable이 열린 구간과 닫힌 구간을 둘 다 본다.

## 보드에서 한 번씩 클록 주기

`manual_clock`은 `STEP`을 FF 두 개로 넘겨 안정 여부를 확인하고, 충분히 오래 유지되면 `clean_clk`를 바꾼다. `d_ff_board`에서 이 출력을 `core`의 클록으로 연결한다. 보드 Design Top을 `d_ff_board`로 두어야 자료실 XDC의 포트 이름이 맞는다.

보드에서는 DIP0으로 D를 정한 뒤 DIP2의 STEP을 올려 Q를 읽는다. 다음 상승 에지를 주려면 STEP을 내린 뒤 다시 올린다.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w11.html)

<details>
<summary>확인 문제 · 다음 상승 직전에 두 Q가 다른 이유는?</summary>

래치는 직전 High 구간에 마지막으로 전달된 0을 기억하고, 플립플롭은 직전 상승 순간의 1을 기억한다. 다음 상승에서 D가 계속 0이면 둘 다 0이 된다.

</details>

관련 원리 · [래치](/archive/digital-logic/05-flip-flops/latches), [에지 트리거 플립플롭](/archive/digital-logic/05-flip-flops/edge-triggered)
