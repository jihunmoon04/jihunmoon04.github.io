---
title: "FPGA에 올리기 · Vivado와 핀 제약"
course: '컴퓨터공학실험2'
week: 'WEEK 01'
summary: "프로젝트 생성부터 FPGA Starter Kit III의 LED 검증까지 따라간다."
updatedAt: 2026-12-04
---


FPGA는 구성 데이터로 내부 논리와 연결을 바꿀 수 있는 칩이다. 실습 장비는 FPGA Starter Kit III, 디바이스는 Artix-7 `xc7a75tfgg484-1`이다. 강의의 설치 흐름은 AMD 계정 생성·인증 → 설치 프로그램 실행 → Artix-7 지원과 케이블 드라이버 선택 → Vivado 시작 화면 확인이다. 수업 환경이 별도 라이선스를 제공하면 License Manager에서 불러온다.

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

1. **Create Project → RTL Project**에서 Parts의 `xc7a75tfgg484-1`을 고른다.
2. **Add or Create Design Sources**에 RTL, **Add or Create Simulation Sources**에 TB를 넣는다. 보드 래퍼가 있으면 Design Top은 래퍼, Simulation Top은 TB로 설정한다.
3. **Run Simulation → Run Behavioral Simulation**에서 내부 신호, 버스 진법, 시간 커서를 설정한다. 자극을 다시 실행할 때 Restart 후 Run All 또는 지정 시간 실행을 쓴다.
4. **Add or Create Constraints**에 XDC를 넣고 합성·구현·bitstream 순서로 실행한다.

## NOT 실습의 XDC와 핀

`inv_board.xdc`는 `inv` 모듈의 `a`와 `y`를 실제 보드에 연결한다. 프로젝트의 Constraints에 다음 두 줄을 추가한다.

```tcl
set_property -dict {PACKAGE_PIN G21 IOSTANDARD LVCMOS33} [get_ports {a}]
set_property -dict {PACKAGE_PIN F15 IOSTANDARD LVCMOS33} [get_ports {y}]
```

### XDC 한 줄 읽기

첫 줄은 오른쪽의 `[get_ports {a}]`부터 읽으면 쉽다. `get_ports`가 Design Top의 `a` 포트를 찾으면, `set_property`가 `-dict` 뒤에 적힌 속성·값의 쌍을 그 포트에 적용한다.

| 코드 | 의미 |
|---|---|
| `[get_ports {a}]` | 최상위 Verilog 모듈에서 이름이 `a`인 포트를 찾는다. |
| `PACKAGE_PIN G21` | 그 포트를 FPGA 칩의 물리 핀 `G21`에 배정한다. 실습 보드에서 G21은 가운데 버튼에 연결되어 있다. |
| `IOSTANDARD LVCMOS33` | 그 포트에 3.3 V LVCMOS 입출력 규격을 지정한다. |

XDC는 Tcl 문법을 따른다. Tcl은 대괄호 `[ ]` 안의 명령을 먼저 실행하고, 그 결과를 바깥 명령의 인수로 넘긴다. `[get_ports {sw[0]}]`에서 바깥 대괄호는 `get_ports`를 실행한다. 안쪽 `{sw[0]}`는 이름 전체를 그대로 넘기므로 비트 인덱스인 `[0]`을 별도 명령으로 해석하지 않는다.

두 XDC 줄을 적용하면 입력 `a`는 가운데 버튼, 출력 `y`는 LED0과 연결된다. 버튼을 떼면 `a=0`이고 인버터 출력 `y=1`이라 LED가 켜진다. 버튼을 누르면 `a=1`, `y=0`이라 꺼진다.

### 핀 맵으로 연결 바꾸기

아래 표는 FPGA Starter Kit III의 물리 핀과 보드 부품을 대응시킨다. 예를 들어 가운데 버튼을 DIP0으로 바꾸려면 `a`의 `PACKAGE_PIN`을 G21에서 J4로 바꾼다. 표의 활성 레벨은 그 신호가 어떤 값에서 동작을 나타내는지 알려 준다. LED0의 활성 레벨은 1이다.

보드의 100 MHz 클록을 쓰는 회로는 입력 포트를 R4에 배정하고 `create_clock -name board_clk -period 10.000 [get_ports {SYS_CLK}]`로 주기를 정의한다. 100 MHz의 한 주기는 10 ns다.

| 장치 | 핀과 활성 레벨 |
|---|---|
| 100 MHz, 전용 리셋 | R4, U7(활성 Low) |
| 버튼 위·왼쪽·중앙·오른쪽·아래 | E21, D21, G21, G22, F21. 눌렀을 때 1 |
| DIP0~7 / DIP8~15 | J4, L3, K3, M2, K6, J6, L5, L4 / Y16, AA16, AB16, AB17, AA13, AB13, AA15, AB15 |
| LED0~7 / LED8~15 | F15, F13, F14, F16, E17, C14, C15, E13 / AA10, AA11, V10, W10, Y11, Y12, W11, W12. 1이 켜짐 |
| 세그먼트 A~G, DP | D20, C20, C22, B22, B21, A21, E22, D22. 1이 켜짐 |
| 자리 DIGIT1~8 | E14, E16, D16, D14, AB11, AB12, AA9, AB10. 1이 선택됨 |

![실습 보드 장치별 FPGA 핀 배치와 활성 레벨](./figures/starter-kit-pins.html)

## 보드에서 어긋날 때

`UCIO-1`은 포트 핀 미할당, `NSTD-1`은 I/O 규격 미지정부터 확인한다. 파형은 맞고 보드만 다르면 최신 bitstream, 물리 핀, 비트 순서, 활성 레벨을 확인한다. U7과 12주차의 활성 High `Reset`은 극성이 다르다. 버튼 한 번에 여러 번 계수되면 동기화 → 디바운스 → 한 주기 에지 펄스를 확인한다. 100 MHz에서 1,000,000클록은 10 ms다.

[1주차 재현용 XDC](/archive/computer-engineering-lab-2/05-final/code/w01.html)
