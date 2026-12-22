---
title: "보수 함수와 섀넌 전개"
course: "디지털 회로개론"
courseSlug: "digital-logic"
week: "NOTE 03"
summary: "함수의 보수를 식으로 구하는 방법을 정리하고, 한 변수의 값에 따라 함수를 둘로 나누는 섀넌 전개와 그 쓰임을 설명한다."
updatedAt: 2026-12-23
tags: ["섀넌 전개", "드모르간 법칙", "간소화"]
---

**섀넌 전개**(Shannon expansion)는 부울 함수를 한 변수가 1일 때와 0일 때의 두 함수로 나누어 적는 방법이다.

진리표 전체를 다루지 않고 식만으로 함수를 변형할 때 두 가지가 필요하다. 하나는 식의 보수를 구하는 것이고, 다른 하나는 변수 하나를 떼어 내 더 작은 함수로 바꾸는 것이다. 이 글은 두 방법을 설명하고, 이를 이용해 식을 줄이는 예를 보인다.

## 보수 함수

함수 f의 **보수 함수** $f'$은 f가 0일 때 1이고 1일 때 0인 함수다. [드모르간 법칙](/archive/digital-logic/02-boolean/boolean-algebra)을 바깥쪽부터 차례로 적용한다.

$$
\begin{aligned}
f &= w'xz + w(x + y'z) \\
f' &= (w'xz)' \cdot (w(x + y'z))' \\
&= (w + x' + z')\,(w' + (x + y'z)') \\
&= (w + x' + z')\,(w' + x'(y + z'))
\end{aligned}
$$

한 번에 하려면 **AND와 OR을 바꾸고 모든 리터럴을 뒤집는다.** 이때 원래의 계산 순서가 유지되도록 괄호를 넣는다. $y'z$는 먼저 계산하던 곱이므로 $(y + z')$에 괄호가 필요하다.

## 섀넌 전개

$f(1, y, z)$는 f의 x에 1을 넣은 함수, $f(0, y, z)$는 0을 넣은 함수다. 두 함수에는 x가 없다.

$$
f(x, y, z) = x \cdot f(1, y, z) + x' \cdot f(0, y, z)
$$

x에 1을 넣으면 우변의 둘째 항이 사라져 $f(1, y, z)$만 남고, 0을 넣으면 첫째 항이 사라진다. 두 경우 모두 좌변과 같으므로 등식이 성립한다.

회로로 보면 **x가 두 함수 중 하나를 고르는** 구조다. 이 부품이 [멀티플렉서](/archive/digital-logic/04-combinational/multiplexer)다.

![x가 0이면 위의 함수를, 1이면 아래의 함수를 고른다](./figures/shannon.svg)

쌍대인 합의 곱 형태도 있다. 여기서는 $f(1)$이 $x'$과, $f(0)$이 x와 짝을 이룬다.

$$
f(x, y, z) = (x' + f(1, y, z))\,(x + f(0, y, z))
$$

모든 변수에 대해 전개를 반복하면 마지막에는 상수 0과 1만 남는다. 1이 남은 곱항들이 바로 [최소항](/archive/digital-logic/02-boolean/canonical-forms)이다.

## 전개로 드러나는 군더더기

$f = wx + w'y + xy$를 w에 대해 전개한다.

- $f(w{=}1) = x + xy = x$
- $f(w{=}0) = y + xy = y$

따라서 $f = wx + w'y$이고 $xy$는 필요 없다. w가 1이면 $xy$는 $wx$에, 0이면 $w'y$에 이미 포함되기 때문이다. 이런 항을 **합의항**(consensus term)이라 하고, 다음 등식을 **합의 정리**라고 한다.

$$
wx + w'y + xy = wx + w'y
$$

## 축소 정리

전개한 식의 양변에 x를 곱하거나 더하면, 바깥에 있는 변수를 이용해 **안쪽의 같은 변수를 상수로** 바꿀 수 있다.

| | 바깥 | 안쪽의 x에 넣는 값 |
|---|---|---|
| $x \cdot f = x \cdot f(1, y, z)$ | x를 곱함 | 1 |
| $x + f = x + f(0, y, z)$ | x를 더함 | 0 |
| $x' \cdot f = x' \cdot f(0, y, z)$ | x′을 곱함 | 0 |
| $x' + f = x' + f(1, y, z)$ | x′을 더함 | 1 |

x를 곱한 식은 x가 1일 때만 의미가 있고, x를 더한 식은 x가 0일 때만 나머지가 결과를 정하기 때문이다. [흡수 법칙](/archive/digital-logic/02-boolean/boolean-algebra)과 보수의 흡수는 이 정리의 특별한 경우다.

다음 식을 줄여 보자.

$$
\begin{aligned}
f &= x + x'y + wx'(w + z)(y' + wz) \\
&= x + y + w(w + z)(y' + wz) && \text{x를 더하므로 안의 } x \to 0 \\
&= x + y + w(y' + z) && \text{w를 곱하므로 안의 } w \to 1 \\
&= x + y + w && \text{y를 더하므로 안의 } y \to 0
\end{aligned}
$$

둘째 줄에서 셋째 줄로 갈 때 $w + z$는 1이 되어 사라지고 $wz$는 z가 된다. 마지막 줄에서는 $y' + z$가 1이 된다.

<details>
<summary>확인 문제 · f(x, y, z) = x + y′z를 y에 대해 두 형태로 전개하면?</summary>

$f(y{=}1) = x$이고 $f(y{=}0) = x + z$이다.

- 곱의 합: $f = y \cdot x + y'(x + z)$
- 합의 곱: $f = (y' + x)(y + x + z)$

</details>
