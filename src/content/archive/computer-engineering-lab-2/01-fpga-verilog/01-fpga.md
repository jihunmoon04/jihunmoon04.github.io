---
title: "FPGA의 LUT와 Vivado 설계 흐름·XDC 핀 제약"
course: "컴퓨터공학실험2"
week: "NOTE 01"
summary: "1주차 · 인버터의 진리표를 FPGA에서 구현하고, 버튼을 눌렀을 때 LED가 꺼지는 신호 경로를 확인한다."
updatedAt: 2026-12-22
---

가운데 버튼을 누르면 LED0이 꺼져야 한다. 이 한 줄의 요구사항에는 세 가지 정보가 숨어 있다. 버튼을 누르면 입력이 1이고, LED는 1에서 켜지며, 회로는 입력을 반전해야 한다. 셋 중 하나만 달라도 같은 코드로 다른 동작을 보게 된다.

## LUT가 표현하는 조합논리

FPGA는 내부 논리와 연결을 설정할 수 있는 칩이다. LUT(lookup table)는 입력 조합을 주소로 삼고 그 주소에 해당하는 진리표의 출력 비트를 내보낸다. 입력이 n개인 임의의 1비트 함수라면 표에 2ⁿ개 항목이 필요하다.

| 입력 a | 저장할 값 y | 버튼 | LED0 |
|---|---|---|---|
| 0 | 1 | 놓음 | 켜짐 |
| 1 | 0 | 누름 | 꺼짐 |

`assign y = ~a;`를 1입력 LUT로 모델링하면 주소 0과 1에 각각 1과 0을 두면 된다. 실제 합성 도구는 이 기능을 다른 논리에 흡수할 수도 있다. RTL 그림에 그려진 게이트 개수와 구현 보고서의 LUT 개수가 항상 일치하지 않는 이유다. 이전 값을 기억해야 할 때는 플립플롭 같은 저장 자원이 필요하다.

## 설계부터 보드까지

RTL은 FPGA에서 구현할 회로의 동작을 기술하고, 테스트벤치(TB)는 그 회로에 입력을 넣고 결과를 관찰하는 데 쓴다. XDC는 보드와 연결할 핀, 입출력 규격, 클록 주기 등의 제약을 Vivado에 알려 준다.

| 단계 | 확인할 것 |
|---|---|
| 기능 설계·Design Entry | 입출력·진리표·예상 파형을 만들고 RTL을 쓴다. |
| Behavioral Simulation | TB로 자극을 주고 RTL의 논리 동작을 점검한다. |
| Synthesis | RTL을 논리 넷리스트로 만든다. RTL Schematic과 최적화 후 Schematic의 목적이 다르다. |
| Implementation | FPGA 자원에 배치·배선하고 DRC와 타이밍을 확인한다. |
| Generate Bitstream | 장치에 쓸 `.bit`를 생성한다. 소스나 제약 변경 후에는 다시 빌드한다. |
| Hardware Manager | 데이터용 Micro USB/JTAG와 전원을 연결하고 Open Target → Auto Connect → Program Device에서 `.bit`를 선택한다. `.ltx`는 ILA 설계의 디버그 프로브 정보다. |
| FPGA Test | DIP·버튼 입력을 바꾸고 LED 또는 7세그먼트에서 기대값과 비교한다. |

실습 대상은 FPGA Starter Kit III의 Artix-7 `xc7a75tfgg484-1`이다. RTL과 TB는 각각 설계 소스와 시뮬레이션 소스에 둔다.

## NOT 실습의 XDC와 핀

`inv_board.xdc`는 `inv` 모듈의 `a`와 `y`를 실제 보드에 연결한다. 프로젝트의 Constraints에 다음 두 줄을 추가한다.

```tcl
set_property -dict {PACKAGE_PIN G21 IOSTANDARD LVCMOS33} [get_ports {a}]
set_property -dict {PACKAGE_PIN F15 IOSTANDARD LVCMOS33} [get_ports {y}]
```

### XDC 한 줄 읽기

`get_ports`는 설계 최상위의 포트를 찾는다. `PACKAGE_PIN`은 물리 핀, `IOSTANDARD`는 전기 규격을 지정한다. 벡터는 `[get_ports {sw[0]}]`처럼 중괄호를 써서 Tcl이 인덱스를 별도 명령으로 실행하지 않게 한다.

두 XDC 줄을 적용하면 입력 `a`는 가운데 버튼, 출력 `y`는 LED0과 연결된다. 버튼을 떼면 `a=0`이고 인버터 출력 `y=1`이라 LED가 켜진다. 버튼을 누르면 `a=1`, `y=0`이라 꺼진다.

### 핀 맵으로 연결 바꾸기

이 보드에서 가운데 버튼을 DIP0으로 바꾸려면 a의 핀을 G21에서 J4로 바꾼다. 다른 보드를 쓸 때는 핀과 전압 규격을 해당 보드 자료에서 다시 확인한다.

100 MHz 클록은 R4에 연결한다. 한 주기가 10 ns이므로 XDC에 `create_clock -name board_clk -period 10.000 [get_ports {SYS_CLK}]`를 쓴다.

![실습 보드 장치별 FPGA 핀 배치와 활성 레벨](./figures/starter-kit-pins.html)

## 보드에서 어긋날 때

`UCIO-1`은 포트 핀 미할당, `NSTD-1`은 I/O 규격 미지정부터 확인한다. 파형은 맞고 보드만 다르면 최신 bitstream, 물리 핀, 비트 순서, 활성 레벨을 확인한다. U7과 12주차의 활성 High `Reset`은 극성이 다르다. 버튼 한 번에 여러 번 계수되면 동기화 → 디바운스 → 한 주기 에지 펄스를 확인한다. 100 MHz에서 1,000,000클록은 10 ms다.

<details>
<summary>확인 문제 · 시뮬레이션은 맞는데 LED가 그대로라면 무엇부터 볼까?</summary>

먼저 시뮬레이션 최상위가 TB이고 합성 최상위가 실제 핀을 가진 모듈인지 구분한다. 그다음 포트 이름, G21과 F15 배정, 활성 레벨을 대조한다. XDC를 바꿨다면 구현과 비트스트림 생성을 다시 한 뒤 새 파일을 내려받는다. 기능 시뮬레이션에는 물리 핀 연결이 들어 있지 않다.

</details>

[1주차 재현용 XDC](/archive/computer-engineering-lab-2/05-final/code/w01.html) · [인버터와 버퍼 RTL](/archive/computer-engineering-lab-2/01-fpga-verilog/02-verilog)
