"""수와 문자열: 나눗셈, 실수 오차, 문자와 바이트"""
import math
from decimal import Decimal


def show(title):
    print(f"\n[{title}]")


show("정수에는 크기 제한이 없다")
print(1_000_000 * 1_000_000, 2 ** 100)

show("나눗셈")
for x, y in [(7, 2), (-7, 2), (7, -2), (-7, -2)]:
    print(f"{x:2} / {y:2} = {x / y:4}   // {x // y:2}   % {x % y:2}   0쪽으로 자르기 {int(x / y):2}")
    assert x == (x // y) * y + x % y

show("큰 정수를 /로 나누면 정확하지 않다")
big = 10 ** 17
print(big // 3, int(big / 3))

show("반올림")
print([round(v) for v in (0.5, 1.5, 2.5, 3.5)], round(2.675, 2))

show("실수 오차")
print(0.1 + 0.2, 0.1 + 0.2 == 0.3, math.isclose(0.1 + 0.2, 0.3))
print(Decimal("0.1") + Decimal("0.2"), Decimal(0.1))

show("인덱스와 슬라이스")
s = "Python"
print(s[0], s[-1], s[1:4], s[:2], s[-3:], s[::-1], repr(s[10:]))
try:
    s[10]
except IndexError as e:
    print("IndexError:", e)

show("문자와 바이트")
text = "한글A"
data = text.encode("utf-8")
print(len(text), len(data), list(data))
print(data.decode("utf-8"))
try:
    text.encode("cp949").decode("utf-8")
except UnicodeDecodeError as e:
    print("UnicodeDecodeError:", e)

show("서식")
price, name = 1234567.891, "수진"
print(f"{price:,.2f} | {name!r} | {name=} | {7:03d} | {0.256:.1%}")
print(", ".join(str(v) for v in [1, 2, 3]))
