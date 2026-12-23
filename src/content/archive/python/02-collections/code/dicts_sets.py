"""딕셔너리와 집합: 해시, 키의 조건, 없는 키"""
from collections import Counter, defaultdict


def show(title):
    print(f"\n[{title}]")


class Counted:
    """== 비교가 몇 번 일어나는지 센다."""
    calls = 0

    def __init__(self, value):
        self.value = value

    def __eq__(self, other):
        Counted.calls += 1
        return self.value == other.value

    def __hash__(self):
        return hash(self.value)


show("없는 값을 찾을 때의 비교 횟수 (원소 1,000개)")
items = [Counted(i) for i in range(1000)]
unique = set(items)
for name, box in [("리스트", items), ("집합", unique)]:
    Counted.calls = 0
    assert Counted(-5) not in box
    print(name, Counted.calls)

show("키의 조건")
for key in [1, "a", None, (1, "a"), (1, [2]), [1], {1: 2}, {1}]:
    try:
        hash(key)
        print(f"{key!r}: 가능")
    except TypeError as e:
        print(f"{key!r}: {e}")

show("같은 키로 취급되는 값")
print({1: "정수", 1.0: "실수", True: "참"}, {1: "수", "1": "문자열"})

show("없는 키")
stock = {"사과": 3, "배": None}
print(stock.get("귤", 0), stock.get("배", 0))
try:
    stock["귤"]
except KeyError as e:
    print("KeyError:", e)
groups = defaultdict(list)
for word in ["감", "귤", "사과"]:
    groups[len(word)].append(word)
print(dict(groups))
groups[9]
print("읽은 뒤:", dict(groups))
print(Counter("banana").most_common(2))

show("순서")
scores = {"수진": 90, "민호": 85}
scores["지아"] = 70
scores["수진"] = 95
print(list(scores.items()))
print(list(dict.fromkeys(["b", "a", "b", "c"])))

show("합치기와 집합 연산")
print({"크기": 10, "색": "검정"} | {"색": "파랑"})
print({1, 2, 3} & {2, 3, 4}, {1, 2} | {2, 3}, {1, 2, 3} - {2}, {1, 2} ^ {2, 3}, {1, 2} <= {1, 2, 3})
print(type({}).__name__, type(set()).__name__)

show("확인 문제")
d = defaultdict(int)
d["a"] += 1
d[(1, 2)] += 1
d[(1.0, 2)] += 1
d["b"]
print(dict(d))
