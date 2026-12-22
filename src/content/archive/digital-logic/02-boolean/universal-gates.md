---
title: "보편 게이트와 NAND 회로"
course: "디지털 회로개론"
courseSlug: "digital-logic"
week: "NOTE 04"
summary: "한 종류의 게이트로 모든 함수를 만들 수 있는 조건을 정의하고, 부울식을 NAND만 쓰는 회로로 바꾸는 절차를 설명한다."
updatedAt: 2026-12-23
tags: ["보편 게이트", "NAND", "회로 합성"]
---

**보편 게이트**(universal gate)는 그것만 써서 **모든 부울 함수**를 만들 수 있는 게이트 또는 게이트의 모임이다. NAND 하나, NOR 하나가 각각 보편 게이트다.

NAND는 AND에 NOT을 붙인 게이트지만, 실제 회로에서는 AND보다 적은 트랜지스터로 만들어진다. 그래서 식을 AND와 OR로 얻은 뒤 NAND 회로로 바꾸는 일이 많다. 이 글은 NAND 하나면 충분한 이유와, 게이트를 낭비하지 않고 바꾸는 방법을 설명한다.

## AND, OR, NOT이 보편인 이유

모든 함수는 [최소항의 합](/archive/digital-logic/02-boolean/canonical-forms)으로 적을 수 있다. 그 식에는 AND, OR, NOT만 나오므로 세 게이트의 모임은 보편이다.

이로부터 판정 기준을 얻는다. **어떤 게이트로 AND, OR, NOT을 모두 만들 수 있으면 그 게이트는 보편이다.**

## NAND 하나로 충분하다

$\text{NAND}(x, y) = (xy)'$이다.

| 만들 것 | NAND로 만든 식 | 개수 |
|---|---|---:|
| NOT | $x' = \text{NAND}(x, x)$ | 1 |
| AND | $xy = \text{NAND}(\text{NAND}(x, y), \text{NAND}(x, y))$ | 2 |
| OR | $x + y = \text{NAND}(x', y') = \text{NAND}(\text{NAND}(x, x), \text{NAND}(y, y))$ | 3 |

NOT은 $\text{NAND}(x, 1)$로도 만들 수 있다. NOR도 같은 방식으로 보편임을 보일 수 있으며, 모든 식이 쌍대가 되어 AND와 OR의 개수가 서로 바뀐다.

반면 AND와 OR만으로는 보편이 아니다. 입력이 모두 1이면 어떤 식으로 연결해도 출력이 1이므로 NOT을 만들 수 없다. XOR만으로도 안 된다. 입력이 모두 0이면 항상 0이 나온다. 보편이 아님을 보일 때는 이처럼 **아무리 연결해도 깨지지 않는 성질**을 찾는다.

## 곱의 합을 NAND로 바꾸기

위의 표대로 게이트를 하나씩 바꾸면 $ab + cd$에는 NAND가 $2 + 2 + 3 = 7$개 필요하다. 식을 먼저 변형하면 세 개로 충분하다.

$$
ab + cd = ((ab)'\,(cd)')' = \text{NAND}(\text{NAND}(a, b), \text{NAND}(c, d))
$$

그림으로 보면 AND와 OR을 잇는 선마다 부정을 두 번 넣은 것이다. 두 번 뒤집으면 원래 값이므로 함수는 변하지 않는다. 입력이 뒤집힌 OR은 드모르간 법칙에 따라 NAND와 같다.

![AND–OR 회로와 NAND–NAND 회로는 모양이 같다](./figures/nand-nand.svg)

그래서 곱의 합으로 된 2단 회로는 **모든 게이트를 NAND로 바꾸기만** 하면 된다. 리터럴 하나로 된 항은 AND를 거치지 않고 OR로 들어가므로 이 항만 보수로 바꾸어 넣는다. $ab + c = \text{NAND}(\text{NAND}(a, b), c')$이다.

## 마지막 연산이 AND일 때

$(a + b)c$처럼 마지막에 하는 연산이 AND면 바로 바꿀 수 없다. 이때는 **보수를 만든 뒤 한 번 더 뒤집는다.**

1. 보수를 구한다. $((a + b)c)' = \text{NAND}(a + b, c)$
2. 안쪽의 OR을 NAND로 바꾼다. $a + b = \text{NAND}(a', b')$
3. 마지막에 뒤집는다. $f = \text{NAND}(1, f')$

![(a + b)c를 NAND 세 개로 만든 회로](./figures/nand-and.svg)

안쪽에 괄호가 더 있으면 각 단계에서 마지막 연산이 OR인지 AND인지 확인하며 같은 절차를 반복한다. NOR로 바꿀 때는 역할이 반대다. 마지막 연산이 AND인 합의 곱이 바로 NOR–NOR 회로가 된다.

<details>
<summary>확인 문제 · 세 입력 중 정확히 두 개가 1일 때 1인 함수를 NAND만으로 만들면 몇 개가 필요할까? 보수 입력은 주어지지 않는다.</summary>

$f = x'yz + xy'z + xyz'$이다. 보수 세 개를 만드는 데 NAND 세 개, 곱항마다 하나씩 세 개, 마지막에 하나를 쓰면 **일곱 개**로 만들 수 있다. 3입력 NAND를 쓴 경우다.

보수 입력이 주어지는 이중 레일이라면 네 개다.

</details>
