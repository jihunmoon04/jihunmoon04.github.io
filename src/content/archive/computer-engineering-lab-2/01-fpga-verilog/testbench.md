---
title: "Verilog 테스트벤치의 시간 단위·지연·파형 검증"
course: "컴퓨터공학실험2"
week: "NOTE 03"
summary: "2주차 · NOT과 BUF에 같은 자극을 넣고, 입력이 바뀌는 시각과 출력이 안정된 뒤의 값을 구분한다."
updatedAt: 2026-12-22
---

인버터와 버퍼의 파형이 모두 0으로 보인다. 입력을 바꾼 직후에 읽었는지, 두 모듈의 포트를 잘못 연결했는지 구별하려면 시간축과 연결표가 모두 필요하다. 첫 실험에서는 0 ns부터 80 ns까지 입력이 두 주기를 돌게 만든다.

## 테스트벤치와 설계 모듈 연결

테스트벤치(TB)는 외부 핀 없이도 입력을 만들어 주는 시뮬레이션 최상위 모듈이다. 검사 대상(DUT)은 [2주차의 inv와 my_buf](/archive/computer-engineering-lab-2/01-fpga-verilog/02-verilog)다. 입력 aa는 절차형 블록이 바꾸고 두 출력은 각 모듈이 구동한다.

```verilog
`timescale 1ns/1ps
module pair_tb;
    reg aa;
    wire inverted, passed;
    inv    u_inv (.a(aa), .y(inverted));
    my_buf u_buf (.a(aa), .y(passed));

    initial begin
        aa = 0;
        repeat (4) begin
            #20;
            aa = ~aa;
        end
        #2 $finish;
    end

    initial begin
        repeat (5) begin
            #1;
            if ({inverted, passed} !== {~aa, aa})
                $fatal(1, "mismatch at %0t", $time);
            #19;
        end
    end
endmodule
```

두 `initial` 블록은 모두 0 ns에 시작한다. 첫 블록은 자극을 만들고 둘째 블록은 1, 21, 41, 61, 81 ns에 검사한다. 검사 뒤 19 ns를 기다렸다가 다음 반복에서 다시 1 ns를 기다리므로 검사 간격은 정확히 20 ns다. 첫 블록이 82 ns에 전체 시뮬레이션을 끝낸다.

## 예상 파형과 주기

| 입력 전환 시각 | 검사 시각 | aa | inverted | passed |
|---:|---:|---:|---:|---:|
| 0 ns | 1 ns | 0 | 1 | 0 |
| 20 ns | 21 ns | 1 | 0 | 1 |
| 40 ns | 41 ns | 0 | 1 | 0 |
| 60 ns | 61 ns | 1 | 0 | 1 |
| 80 ns | 81 ns | 0 | 1 | 0 |

상승 에지가 20 ns와 60 ns에 있으므로 주기는 40 ns다. 20 ns는 한 번 뒤집히는 데 걸리는 반주기다. `!==`는 X와 Z까지 구분한다. 기대한 0이나 1 대신 미정값이 남아 있어도 오류를 보고한다.

## 시간 단위와 지연문의 위치

`1ns/1ps`에서 첫 단위는 지연값의 배율이고 둘째 단위는 반올림 정밀도다. `#1.0055`는 1.006 ns가 된다. `10ns/1ns`에서 `#1.55`는 15.5 ns를 1 ns 단위로 반올림해 16 ns가 된다.

0 ns에 b가 0이고 3 ns부터 1이라고 하자. 각 문장은 서로 다른 실험에서 0 ns에 실행하며 단위는 1 ns다.

| 문장 | b를 읽을 때 | 5 ns의 a | 다음 문장 시작 |
|---|---:|---:|---:|
| `#5 a = b;` | 5 ns | 1 | 5 ns |
| `a = #5 b;` | 0 ns | 0 | 5 ns |
| `a <= #5 b;` | 0 ns | 0 | 0 ns |

마지막 문장은 5 ns의 갱신을 예약하고 즉시 진행한다. 지연을 뺀 두 대입의 차이는 [레지스터 값 교환 예제](/archive/computer-engineering-lab-2/01-fpga-verilog/assignment-timing)에서 확인한다.

## 원본 TB에서 초기화 순서 확인

[실습 파일의 inv_tb](/archive/computer-engineering-lab-2/05-final/code/w02.html)는 `initial aa = 1'b0;`과 `always aa = #100 ~aa;`를 별도 블록에 둔다. 두 번째 블록은 0 ns에 우변부터 평가한다. 초기화보다 먼저 실행되면 X를 읽어 100 ns 뒤 다시 X를 쓸 수 있다. 의도한 주기 200 ns를 안정적으로 재현하려면 다음처럼 한 블록에서 순서를 정한다.

```verilog
initial begin
    aa = 1'b0;
    forever #100 aa = ~aa;
end
```

별도 종료 블록에서 `#1000; $finish;`로 멈춘다. Vivado에서 설계 소스에 두 모듈을 추가하고 위의 `pair_tb`를 시뮬레이션 최상위로 지정하면 20 ns 간격의 비교 실험을 할 수 있다. 같은 회로를 보드에 올릴 때는 지연문으로 시간을 만들지 않고 보드 클록을 기준으로 센다.

<details>
<summary>확인 문제 · 0 ns에 0으로 시작해 20 ns마다 반전할 때 80 ns의 값은?</summary>

80 ns 전환 직전의 aa는 1이고 갱신 후에는 0이다. 반전 출력도 0에서 1로 바뀐다. 정확히 경계에 놓인 커서로는 어느 쪽 값을 읽었는지 확인해야 한다.

</details>
