---
title: "4비트 가산·감산과 BCD 가산기"
course: '컴퓨터공학실험2'
week: 'WEEK 10'
summary: "1비트 모듈 연결, 자리올림, 6 보정, 테스트 범위를 검산한다."
updatedAt: 2026-12-02
---


## 1비트 모듈 네 개를 연결

4비트 병렬 가산기는 A와 B의 각 자리를 병렬로 받지만 내부 자리올림은 LSB에서 MSB로 전달된다. `FA0`의 자리올림 출력 `c1`이 `FA1`의 입력이다. 감산기는 같은 방식으로 빌림을 전달한다. 포트 이름과 대소문자는 해당 프로젝트의 `full_adder`, `full_subtractor`와 일치해야 한다.

```verilog
full_subtractor FS0 (.A(A[0]), .B(B[0]), .bin(bin), .D(D[0]), .bout(b1));
full_subtractor FS1 (.A(A[1]), .B(B[1]), .bin(b1),  .D(D[1]), .bout(b2));
full_subtractor FS2 (.A(A[2]), .B(B[2]), .bin(b2),  .D(D[2]), .bout(b3));
full_subtractor FS3 (.A(A[3]), .B(B[3]), .bin(b3),  .D(D[3]), .bout(b4));
```

| 입력 | 4비트 결과 | 밖으로 나온 비트 |
|---|---|---|
| 15+1+0 | 0000 | carry=1 |
| 7+8+0 | 1111 | carry=0 |
| 3−5−0 | 1110 | borrow=1 |
| 5−3−1 | 0001 | borrow=0 |

가산 TB는 `{carry,result}`를 5비트 기대합과 비교한다. 감산 TB는 `A-B-bin`의 하위 4비트와 `A < B+bin`을 따로 계산한다. 폭을 명시하거나 TB의 정수 변수를 써서 `15+1`이 비교식에서 4비트로 잘리지 않게 한다. 16×16×2=512조합으로 확인할 수 있다.

## BCD는 10이 되면 보정한다

첫 `adder4`의 출력은 `{K,S}`다. 원래 합이 10~19일 때 `Cout`을 1로 하고 하위 4비트에 `0110`을 더한다. `K=1`인 16~19도 조건에 포함한다.

```verilog
assign Cout = K | (S[3] & S[2]) | (S[3] & S[1]);
adder4 ADD2 (.A(S), .B({1'b0, Cout, Cout, 1'b0}),
             .Cin(1'b0), .S(Sum), .C4(correction_carry));
```

| 10진 원합 | 원래 `K S` | 보정 | 최종 `Cout Sum` |
|---|---|---|---|
| 9 | 0 1001 | 0000 | 0 1001 |
| 10 | 0 1010 | 0110 | 1 0000 |
| 15 | 0 1111 | 0110 | 1 0101 |
| 16 | 1 0000 | 0110 | 1 0110 |
| 19 | 1 0011 | 0110 | 1 1001 |

`9+9+1=19`에서 두 번째 가산기의 캐리는 0이어도 10진 올림은 1이다. 입력은 각 자리 0~9와 `Cin`이라 유효 조합은 200개다. 기대 일의 자리는 `total % 10`, 기대 올림은 `total >= 10`이다. 보드 LED에서 carry와 result를 따로 읽고 9→10, 15→16 경계부터 확인한다.

[10주차 RTL·TB·XDC 전문](/study/computer-engineering-lab-2/05-final/code/w10.html)
