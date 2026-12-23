"""이름과 객체: 대입, 가변 객체와 불변 객체, is와 =="""


def show(title):
    print(f"\n[{title}]")


show("대입은 객체를 복사하지 않는다")
a = [1, 2]
b = a
b += [3]            # 같은 리스트에 원소를 더한다
print(a, b, a is b)
b = b + [4]         # 새 리스트를 만들어 b만 옮긴다
print(a, b, a is b)

show("같은 +=도 타입에 따라 다르다")
n = 1
m = n
m += 1
print("정수:", n, m)
p = [1]
q = p
q += [2]
print("리스트:", p, q)

show("튜플 안의 리스트")
t = ([1], 2)
t[0].append(9)
print(t)
try:
    t[1] = 3
except TypeError as e:
    print("TypeError:", e)

show("==와 is")
a = [1, 2]
b = a
c = [1, 2]
print("a, b:", a == b, a is b)
print("a, c:", a == c, a is c)

show("작은 정수의 재사용 (CPython의 구현 방식)")
print(int("256") is int("256"), int("257") is int("257"))

show("del은 이름을 지운다")
first = [1, 2]
second = first
del first
print(second)
try:
    first
except NameError as e:
    print("NameError:", e)
