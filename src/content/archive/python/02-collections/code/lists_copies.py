"""리스트와 튜플: 바꾸는 연산, 얕은 복사와 깊은 복사"""
import copy
from collections import deque


def show(title):
    print(f"\n[{title}]")


show("튜플을 만드는 것은 쉼표다")
print(type((1)).__name__, type((1,)).__name__)

show("언패킹")
first, *rest = [1, 2, 3]
print(first, rest)
a, b = 1, 2
a, b = b, a
print(a, b)

show("바꾸는 메서드는 None을 돌려준다")
nums = [3, 1, 2]
print("sorted:", sorted(nums), "원본:", nums)
print("sort의 반환값:", nums.sort(), "원본:", nums)

show("append와 extend")
x, y = [1], [1]
x.append([2, 3])
y.extend([2, 3])
print(x, y)

show("얕은 복사")
a = [[1, 2], [3]]
b = a.copy()
b.append([4])
b[0].append(9)
print("a =", a)
print("b =", b)
print("바깥이 같은가:", a is b, "/ 안쪽이 같은가:", a[0] is b[0])

show("깊은 복사")
a = [[1, 2], [3]]
c = copy.deepcopy(a)
c[0].append(9)
print("a =", a)
print("c =", c)

show("곱셈으로 만든 이차원 리스트")
wrong = [[0] * 3] * 2
wrong[0][0] = 1
right = [[0] * 3 for _ in range(2)]
right[0][0] = 1
print("[[0] * 3] * 2  →", wrong)
print("컴프리헨션      →", right)

show("deque")
queue = deque([1, 2, 3])
queue.append(4)
print(queue.popleft(), queue)

show("확인 문제")
a = [1, [2, 3], (4, 5)]
b = a[:]
b[0] = 10
b[1] += [6]
b[2] += (7,)
print("a =", a)
print("b =", b)
