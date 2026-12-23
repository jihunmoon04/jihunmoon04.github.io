"""컴프리헨션과 정렬: 두 가지 if, key 함수, 안정 정렬"""


def show(title):
    print(f"\n[{title}]")


nums = [3, -1, 4, -5]

show("고르는 if와 바꾸는 if")
print([n * 10 for n in nums if n > 0])
print([n if n > 0 else 0 for n in nums])

show("리스트, 집합, 딕셔너리")
words = ["a", "bb", "cc"]
print([len(w) for w in words], {len(w) for w in words}, {w: len(w) for w in words})

show("겹친 for")
table = [[1, 2], [3, 4]]
print([x for row in table for x in row])
print([[x * 10 for x in row] for row in table])

show("key 함수")
fruits = ["banana", "kiwi", "Apple"]
print(sorted(fruits), sorted(fruits, key=len), sorted(fruits, key=str.lower))
print(max(fruits, key=len), max([], default=0))

calls = []
sorted(fruits, key=lambda w: calls.append(w) or len(w))
print("key 함수가 불린 횟수:", len(calls))

show("여러 기준")
people = [("수진", 90), ("민호", 85), ("지아", 90), ("도윤", 85)]
print("점수 내림차순, 이름 오름차순:", sorted(people, key=lambda p: (-p[1], p[0])))
step = sorted(people, key=lambda p: p[0], reverse=True)
step = sorted(step, key=lambda p: p[1])
print("점수 오름차순, 이름 내림차순:", step)

show("reverse=True와 [::-1]")
print(sorted(people, key=lambda p: p[1], reverse=True))
print(sorted(people, key=lambda p: p[1])[::-1])

show("None이 섞인 목록")
values = [3, None, 1, None]
try:
    sorted(values)
except TypeError as e:
    print("TypeError:", e)
print(sorted(values, key=lambda v: (v is None, v)))
