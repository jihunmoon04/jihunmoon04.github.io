"""이터레이터와 제너레이터: next(), yield, 지연 계산"""
import sys
from itertools import islice


def show(title):
    print(f"\n[{title}]")


show("for 문이 하는 일")
it = iter(["a", "b"])
while True:
    try:
        print(next(it))
    except StopIteration:
        print("StopIteration: 끝")
        break


def steps():
    print("  A 실행")
    yield 1
    print("  B 실행")
    yield 2
    print("  C 실행")


show("yield에서 멈추고 이어진다")
g = steps()
print("steps()를 불렀지만 아직 실행되지 않았다")
print("받은 값:", next(g))
print("받은 값:", next(g))
try:
    next(g)
except StopIteration:
    print("더 내줄 값이 없다")


def naturals():
    n = 1
    while True:
        yield n
        n += 1


show("필요한 만큼만 계산하기")
print(list(islice(naturals(), 5)))
print(next(n for n in naturals() if n * n > 200))
print("리스트:", sys.getsizeof([n for n in range(100_000)]), "바이트 / 제너레이터:",
      sys.getsizeof(n for n in range(100_000)), "바이트")


def flatten(items):
    for item in items:
        if isinstance(item, list):
            yield from flatten(item)
        else:
            yield item


show("yield from")
print(list(flatten([1, [2, [3, 4]], 5])))

show("한 번만 쓸 수 있다")
squares = (n * n for n in range(3))
print(sum(squares), sum(squares))


def numbers():
    print("시작", end=" ")
    for n in [1, 2, 3]:
        print(f"만듦{n}", end=" ")
        yield n


show("확인 문제")
gen = (n * 10 for n in numbers() if n > 1)
print("준비", end=" ")
print(next(gen))
print(list(gen))
