---
title: "NAND·NOR·XOR·AOI · 부정 위치 검증"
course: '컴퓨터공학실험2'
week: 'WEEK 04'
summary: "다중입력 게이트와 연쇄 버전이 언제 다른지 완전탐색한다."
updatedAt: 2026-12-03
---


## 출력 하나로 줄이는 연산

| 회로 | 직접 구현과 기대값 |
|---|---|
| NAND3 / NAND4 | `~(&v)` 또는 `~(a & b & c & d)`. 전부 1일 때만 0 |
| NOR3 / NOR4 | `~(\|v)`. 전부 0일 때만 1 |
| XOR4 | `^v`. 1이 홀수 개면 1 |
| AOI | `e=a&b; f=c&d; g=~(e\|f);`. 두 곱 항이 모두 0이어야 최종값 1 |

직렬 NAND는 첫 단계부터 반전한다. 제출 RTL `lab4_nand4`는 `e=~(a&b)`, `f=~(e&c)`, `g=~(f&d)`다. 입력 `1111`에서 `e,f,g=0,1,0`으로 직접형과 우연히 일치한다. `0011`에서는 `1,0,1`이지만 차이를 드러내는 입력인 `1101`에서는 `0,1,0`이다. 이때 직접 NAND4는 1이다. NOR도 단계 사이에 보수가 있으면 일반 결합법칙을 적용할 수 없다. XOR는 반전에 의한 이 문제가 없어서 `((a^b)^c)^d`와 직접형의 최종값이 같다. **직접형과 동등한 2입력 NAND 구현**은 각 중간 AND가 필요할 때 NAND 출력을 한 번 더 반전하고, 최종 단계에서만 부정이 남도록 연결한다.

**입력 1101을 계산해 보기.** 직접 NAND4는 네 입력의 AND가 0이므로 1을 출력한다. 직렬형은 앞 단계의 결과가 이미 반전되어 다음 입력으로 들어간다. `e=~(1&1)=0`, `f=~(0&0)=1`, `g=~(1&1)=0` 순서로 계산된다.

### 같은 입력으로 직접형과 연쇄형 비교

재현 RTL은 여섯 결과를 왼쪽부터 NAND3, NAND4, NOR3, NOR4, XOR4, AOI로 담는다. `cascaded_y[5]`와 `cascaded_y[3]`은 다음 단계의 입력에도 연결된다.

```verilog
module lecture_gates (
    input wire [3:0] v,
    output wire [5:0] direct_y, cascaded_y
);
    wire a=v[3], b=v[2], c=v[1], d=v[0];
    wire n2=~(a&b), r2=~(a|b), x2=a^b;
    assign direct_y = {~(&v[3:1]), ~(&v), ~(|v[3:1]), ~(|v),
                       (^v), ~((a&b)|(c&d))};
    assign cascaded_y[5] = ~(n2 & c);
    assign cascaded_y[4] = ~(cascaded_y[5] & d);
    assign cascaded_y[3] = ~(r2 | c);
    assign cascaded_y[2] = ~(cascaded_y[3] | d);
    assign cascaded_y[1] = (x2^c)^d;
    assign cascaded_y[0] = ~((a&b)|(c&d));
endmodule
```

## 소스와 파형

- `lab4_nand3/4`, `lab4_nor3/4`은 `sw[0]`부터 A, B, C, D로 배정한다. 반면 `{a,b,c,d}`에서는 맨 오른쪽의 d가 최하위 비트다.
- `lab4_xor4`, `lab4_aoi4`에서 세 중간·최종 출력은 개별 인덱스 `led[0]`, `led[1]`, `led[2]`이고 `led[3]`은 사용하지 않으므로 0이다.
- 재현 TB는 3입력 8개와 4입력 16개 조합을 전부 검사한다. 작업본 TB는 LED 버스를 읽으므로 중간 신호도 파형에 추가할 수 있다.
- AOI에서 `a=b=1,c=d=0`이면 `e=1,f=0,g=0`이다. 부정 기호 하나가 빠지면 같은 입력에서 `g=1`이 되어 바로 확인할 수 있다.

`lecture_gates_tb.v`는 16개 입력을 순회한다. XOR와 AOI는 모든 입력에서 두 코드의 결과를 비교하고 NAND와 NOR는 차이가 드러나는 입력을 따로 확인한다. `2'b10`에서 왼쪽 비트는 직접형, 오른쪽 비트는 연쇄형이다.

```verilog
`timescale 1ns/1ps
module lecture_gates_tb;
    reg [3:0] v;
    wire [5:0] direct_y, cascaded_y;
    integer i;
    lecture_gates dut(v,direct_y,cascaded_y);
    initial begin
        for (i=0; i<16; i=i+1) begin
            v=i[3:0]; #1;
            if (direct_y[1:0] !== cascaded_y[1:0])
                $fatal(1, "XOR/AOI mismatch v=%b", v);
            if (v==4'b1101 && {direct_y[4],cascaded_y[4]} !== 2'b10)
                $fatal(1, "NAND comparison");
            if (v==4'b0010 && {direct_y[2],cascaded_y[2]} !== 2'b01)
                $fatal(1, "NOR comparison");
        end
        $display("PASS lecture_gates_tb");
        $finish;
    end
endmodule
```

## FPGA에서 중간값을 LED로 보기

보드용 `lab4_nand4`는 `sw[0]`부터 A에 연결하고, 단계별 출력 세 개를 LED에 보낸다. `sw`와 `led`의 인덱스를 아래 XDC와 대응시킨다.

위의 논리 입력 `ABCD=1101`을 보드에서 만들 때는 `sw[0]=1, sw[1]=1, sw[2]=0, sw[3]=1`로 둔다. 따라서 버스를 `sw[3:0]` 순서로 읽으면 `1011`이고, 실제로는 DIP0·DIP1·DIP3을 켠다. LED0과 LED2는 꺼지고, 중간 결과인 LED1만 켜져야 한다.

```verilog
`timescale 1ns / 1ps

module lab4_nand4 (
    input  wire [3:0] sw,
    output wire [3:0] led
);
    wire a = sw[0];
    wire b = sw[1];
    wire c = sw[2];
    wire d = sw[3];

    wire e = ~(a & b);
    wire f = ~(e & c);
    wire g = ~(f & d);

    assign led[0] = e;
    assign led[1] = f;
    assign led[2] = g;
    assign led[3] = 1'b0;
endmodule
```

```tcl
# For the four-bit Lab 4 designs with sw[3:0] and led[3:0].
set_property -dict {PACKAGE_PIN J4 IOSTANDARD LVCMOS33} [get_ports {sw[0]}]
set_property -dict {PACKAGE_PIN L3 IOSTANDARD LVCMOS33} [get_ports {sw[1]}]
set_property -dict {PACKAGE_PIN K3 IOSTANDARD LVCMOS33} [get_ports {sw[2]}]
set_property -dict {PACKAGE_PIN M2 IOSTANDARD LVCMOS33} [get_ports {sw[3]}]
set_property -dict {PACKAGE_PIN F15 IOSTANDARD LVCMOS33} [get_ports {led[0]}]
set_property -dict {PACKAGE_PIN F13 IOSTANDARD LVCMOS33} [get_ports {led[1]}]
set_property -dict {PACKAGE_PIN F14 IOSTANDARD LVCMOS33} [get_ports {led[2]}]
set_property -dict {PACKAGE_PIN F16 IOSTANDARD LVCMOS33} [get_ports {led[3]}]
```

**연습** `a,b,c,d=1,1,0,1`일 때 직접형 XOR4는 `1`, 직접형 NAND4도 `1`, 직렬 NAND4는 `0`이다. 각각 어느 중간 연산에서 다른 결과가 나오는지 적어 본다.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w04.html)
