"""참·거짓 판정과 반복문: and·or의 값, 순회 중 수정, for…else"""


def show(title):
    print(f"\n[{title}]")


show("거짓으로 취급되는 값")
for v in [None, False, 0, 0.0, "", [], {}, set(), range(0)]:
    assert not v
print("모두 거짓")
print([bool(v) for v in ["0", "False", " ", [0], -1]])

show("and와 or는 피연산자를 돌려준다")
print(repr("" or "이름 없음"), 3 and 5, [] and 5, 0 or None)


def with_or(limit=None):
    return limit or 10


def with_none(limit=None):
    return 10 if limit is None else limit


show("0과 None을 구분하기")
print("or:", with_or(), with_or(0), " is None:", with_none(), with_none(0))

show("enumerate와 zip")
names, scores = ["수진", "민호", "지아"], [90, 85]
print(list(enumerate(names, start=1)))
print(list(zip(names, scores)))
try:
    list(zip(names, scores, strict=True))
except ValueError as e:
    print("ValueError:", e)

show("반복 변수에 대입해도 다음 회차는 그대로다")
for i in range(3):
    print(i, end=" ")
    i += 10
print("| 반복이 끝난 뒤 i =", i)

show("순회 중에 원소를 지우면 건너뛴다")
nums = [1, 2, 2, 3]
for x in nums:
    if x == 2:
        nums.remove(x)
print("순회하며 remove:", nums)
nums = [1, 2, 2, 3]
print("새 리스트:", [x for x in nums if x != 2])


def report(numbers):
    for n in numbers:
        for d in range(2, n):
            if n % d == 0:
                print(f"{n}={d}×{n // d}", end=" ")
                break
        else:
            print(f"{n}=소수", end=" ")
    print()


show("for…else")
report([2, 4, 5, 9])
