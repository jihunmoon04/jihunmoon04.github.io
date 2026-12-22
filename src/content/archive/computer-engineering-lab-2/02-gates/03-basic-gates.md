---
title: "AND·OR·NOT 게이트와 다입력 회로의 진리표 검증"
course: "컴퓨터공학실험2"
week: "NOTE 02"
summary: "3주차 · 같은 함수를 직접식과 2입력 게이트로 구현하고, 중간 출력과 최종 출력을 분리해 검사한다."
updatedAt: 2026-12-22
---

## 회로에서 Verilog로

AND는 모든 입력이 1일 때, OR는 하나 이상의 입력이 1일 때 1을 출력한다. NOT은 입력 한 비트를 반전한다. 여러 입력을 받는 AND와 OR는 2입력 게이트를 차례로 연결해 구현할 수 있다.

| 회로 | 직접 구현 | 두 입력 게이트를 이어 쓰는 구현 |
|---|---|---|
| 3입력 AND | `a & b & c` | `d=a&b`, `e=d&c` |
| 4입력 AND | `a & b & c & d` | `e=a&b`, `f=e&c`, `g=f&d` |
| 3입력 OR | `a \| b \| c` | `d=a\|b`, `e=d\|c` |
| 4입력 OR | `a \| b \| c \| d` | `e=a\|b`, `f=e\|c`, `g=f\|d` |
| NOT / BUF | `~a` / `a` | BUF는 `~(~a)`로도 표현 가능 |

### 직렬 AND와 OR의 RTL

4입력 회로 `and4_b`와 `or4_b`에서 `e`는 a와 b를 연산한 값이고, `f`는 여기에 c를 반영한 값이다. 마지막으로 d를 반영한 `g`를 직접 구현한 식의 출력과 비교한다.

```verilog
`timescale 1ns / 1ps

module and4_b (
    input  a,
    input  b,
    input  c,
    input  d,
    output e,
    output f,
    output g
);
    assign e = a & b;
    assign f = e & c;
    assign g = f & d;

endmodule

`timescale 1ns / 1ps

module or4_b (
    input  a,
    input  b,
    input  c,
    input  d,
    output e,
    output f,
    output g
);
    assign e = a | b;
    assign f = e | c;
    assign g = f | d;

endmodule
```

## TB에서 입력 16개 만들기

`tb_and4_b.v`는 `and4_b`를 연결하고 정수 `i`로 입력 네 비트를 만든다. 출력 `e,f,g`를 모두 파형 창에 올린다.

```verilog
// tb_and4_b에서 반복문을 대체하는 예
for (i = 0; i < 16; i = i + 1) begin
    {a,b,c,d} = i;
    #1;
    if (g !== (&{a,b,c,d})) $fatal(1, "AND mismatch");
    #19;
end
```

`{a,b,c,d}=i;`는 `i`의 하위 4비트를 왼쪽부터 나눠 준다. `i=9`이면 `1001`이며 `a`가 MSB다. `tb_and4_b`는 초기 0000을 20ns 유지한 후, `for` 루프로 다시 0000부터 각 20ns간 준다. 따라서 파형의 첫 0000 구간이 40ns인 것은 정상이다.

| A B C D | AND E F G | OR E F G |
|---|---|---|
| 0 0 0 0 | 0 0 0 | 0 0 0 |
| 1 0 1 1 | 0 0 0 | 1 1 1 |
| 1 1 0 1 | 1 0 0 | 1 1 1 |
| 1 1 1 1 | 1 1 1 | 1 1 1 |

**파형 읽기.** 원본 TB에서 i=1이 되는 40 ns에는 0001이 들어온다. AND는 e, f, g가 모두 0이다. OR는 앞의 세 입력이 0이어서 e와 f는 그대로지만 마지막 d가 1이어서 g가 올라간다. 자동 검사용 전체 모듈은 자료실의 `lecture_and_or_tb`에서 확인할 수 있다.

## FPGA 핀 연결

재현한 `and_or4_board.xdc`는 제출 RTL의 A~D를 DIP0~3에, E~G를 LED0~2에 연결한다.

```tcl
# Use with and4_b or or4_b. A is physical DIP0.
set_property -dict {PACKAGE_PIN J4 IOSTANDARD LVCMOS33} [get_ports {a}]
set_property -dict {PACKAGE_PIN L3 IOSTANDARD LVCMOS33} [get_ports {b}]
set_property -dict {PACKAGE_PIN K3 IOSTANDARD LVCMOS33} [get_ports {c}]
set_property -dict {PACKAGE_PIN M2 IOSTANDARD LVCMOS33} [get_ports {d}]
set_property -dict {PACKAGE_PIN F15 IOSTANDARD LVCMOS33} [get_ports {e}]
set_property -dict {PACKAGE_PIN F13 IOSTANDARD LVCMOS33} [get_ports {f}]
set_property -dict {PACKAGE_PIN F14 IOSTANDARD LVCMOS33} [get_ports {g}]
```

최종 논리값이 같아도 실제 전파 지연이 같다고 단정할 수 없다. 평균 전파 지연은 `(tPHL+tPLH)/2`이고, RTL Behavioral Simulation의 무지연 모델과 실제 경로의 지연을 구별한다. 구현 단계에서 LUT 최적화로 두 구현이 유사해질 수도 있다. 핀 지정과 다운로드 순서는 [1주차](/archive/computer-engineering-lab-2/01-fpga-verilog/01-fpga)에서 확인한다.

<details>
<summary>확인 문제 · 1110과 1101을 AND 회로의 LED로 구별할 수 있을까?</summary>

두 입력 모두 g는 0이다. 1110의 e, f는 1, 1이고 1101의 e, f는 1, 0이다. 세 번째 입력까지 계산한 f를 보면 구별할 수 있다.

</details>

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w03.html)
