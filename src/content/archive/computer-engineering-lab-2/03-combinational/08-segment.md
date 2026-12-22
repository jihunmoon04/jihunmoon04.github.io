---
title: "HEX 7세그먼트 디코더와 자리 선택 신호"
course: "컴퓨터공학실험2"
week: "NOTE 03"
summary: "8주차 · 입력 0~F를 일곱 출력으로 변환하고 세그먼트 순서와 활성 극성을 보드 핀에 맞춘다."
updatedAt: 2026-12-22
---

## 어떤 LED가 켜지는가

7세그먼트 표시기는 일곱 개의 LED로 숫자와 문자를 표시한다. 가로획은 위에서부터 A, G, D이고, 왼쪽 세로획은 위에서부터 F, E, 오른쪽은 B, C다. 실습 보드는 공통 캐소드 방식이므로 출력이 1인 획이 켜진다. 표의 비트 순서는 왼쪽부터 ABCDEFG다.

| HEX | ABCDEFG | HEX | ABCDEFG |
|---|---|---|---|
| 0 | 1111110 | 8 | 1111111 |
| 1 | 0110000 | 9 | 1111011 |
| 2 | 1101101 | A | 1110111 |
| 3 | 1111001 | b | 0011111 |
| 4 | 0110011 | C | 1001110 |
| 5 | 1011011 | d | 0111101 |
| 6 | 1011111 | E | 1001111 |
| 7 | 1110000 | F | 1000111 |

대문자 `B,D` 대신 모양이 구별되는 `b,d`를 쓴다. 0~F 전부 표시하므로 10~15도 유효하다. DP는 항상 0이고, `digit=8'b00000001`로 한 자리를 고정한다. `ABCDEFG`와 `GFEDCBA` 포장 순서를 바꾸면 같은 값으로 다른 획이 켜진다.

![7세그먼트 공통 캐소드 0~F 진리표와 카르노맵 논리식](./figures/segment7-hex.html)

## 카르노맵에서 Verilog로

입력 스위치 `sw[3:0]`를 상위 비트부터 `a, b, c, d`로 놓는다. 맨 위 획 A는 표시 문자가 `1, 4, b, d`일 때만 꺼진다. 행·열은 `00,01,11,10` 순으로 둔다. 예를 들어 `m0,m2,m8,m10` 네 모서리를 묶으면 `~b & ~d`다. 나머지도 1만 포함하는 묶음으로 덮으면 작업본의 식을 얻는다.

```verilog
module segment7 (
    input wire [3:0] sw,
    output wire A, B, C, D, E, F, G,
    output wire dp,
    output wire [7:0] digit
);

    wire a, b, c, d;

    assign {a, b, c, d} = sw;

    // Segment outputs A to G (1: on)
    assign A = (~a & b & d) | (~a & c) | (a & ~b & ~c)
                  | (a & ~d) | (~b & ~d) | (b & c);
    assign B = (~a & ~b) | (~a & ~c & ~d) | (~a & c & d)
                  | (a & ~c & d) | (~b & ~d);
    assign C = (~a & b) | (~a & ~c) | (~a & d)
                  | (a & ~b) | (~c & d);
    assign D = (~a & ~b & ~d) | (a & ~c) | (~b & c & d)
                  | (b & ~c & d) | (b & c & ~d);
    assign E = (a & b) | (a & c) | (~b & ~d) | (c & ~d);
    assign F = (~a & b & ~c) | (a & ~b) | (a & c)
                  | (b & ~d) | (~c & ~d);
    assign G = (~a & b & ~c) | (a & ~b) | (a & d)
                  | (~b & c) | (c & ~d);

    assign dp = 1'b0;
    assign digit = 8'b00000001;

endmodule
```

다른 획도 표의 해당 열만 꺼내 독립적으로 최소화한다. 전체 패턴을 구현하는 `case (sw)`에서도 모든 선택과 `default`를 대입하면 조합회로가 된다.

### 0~F를 차례로 찍는 테스트벤치

시뮬레이션 최상위 `segment7_tb`가 16개 입력을 10ns씩 준다. 파형 창에서 일곱 획을 `{A,B,C,D,E,F,G}` 순서로 읽고 위 표와 비교한다. `dp`와 `digit`도 함께 올려 고정값을 확인한다.

```verilog
// segment7_tb의 자극을 반복문으로 줄인 예
for (i = 0; i < 16; i = i + 1) begin
    sw = i[3:0];
    #10;
end
```

**숫자 2를 파형에서 읽기.** TB는 20 ns에 `sw=4'h2`를 대입한다. 출력이 갱신된 뒤 `{A,B,C,D,E,F,G}=1101101`을 확인한다. 1인 위치를 위 표의 획 이름으로 바꾸면 A·B·D·E·G가 켜지고 C·F는 꺼진다. `dp=0`, `digit[0]=1`이므로 점을 끈 상태로 첫 자리에 이 모양을 표시한다.

## 숫자와 문자 패턴 대조

문자 A는 맨 아래 획 D만 꺼져 `1110111`이다. 2와 A에서 공통으로 빠진 획이 있다면 핀 배정부터 확인한다.

## 보드에서 확인하기

`segment7.xdc`에서 앞의 네 줄은 입력 스위치, 다음 여덟 줄은 획과 DP, 마지막 여덟 줄은 자리 선택이다.

DIP0(J4)은 `sw[3]`, DIP3(M2)은 `sw[0]`에 연결한다. 숫자 8로 일곱 획을 한 번에 켜 본다. 대문자 A와 소문자 a는 다른 신호다.

파형에서 본 숫자 2를 보드에서 재현하려면 `sw[3:0]=0010`을 만들어야 한다. 해당 XDC에서 `sw[1]`의 물리 핀은 K3이므로, 핀 맵에서 K3에 대응하는 DIP2만 켠다.

[파일 다운로드와 추가 실습 버전](/archive/computer-engineering-lab-2/05-final/code/w08.html)

<details>
<summary>확인 문제 · 10부터 15까지를 무관항으로 바꿔도 될까?</summary>

입력이 한 자리 BCD로 제한되고 범위 밖 출력의 규정이 없는 회로에서만 가능하다. 여기서는 10에서 A를 표시해야 한다. [무관항의 적용 조건](/archive/computer-engineering-lab-2/logic-minimization/dont-care)처럼 먼저 입력 규격을 정한다.

</details>
