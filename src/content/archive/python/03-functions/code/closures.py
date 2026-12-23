"""스코프와 클로저: 이름을 찾는 순서, nonlocal, 늦은 바인딩"""
from functools import partial


def show(title):
    print(f"\n[{title}]")


count = 0


def read():
    return count


def increase():
    count += 1


def increase_global():
    global count
    count += 1


show("대입하면 지역 이름이 된다")
print("read():", read())
try:
    increase()
except UnboundLocalError as e:
    print("UnboundLocalError:", e)
increase_global()
print("global로 선언한 뒤:", count)

show("블록은 스코프를 만들지 않는다")
if True:
    inside = "if 안에서 만든 이름"
print(inside)


class Box:
    size = 3

    def bad(self):
        return size

    def good(self):
        return self.size


try:
    Box().bad()
except NameError as e:
    print("메서드에서 size:", e)
print("메서드에서 self.size:", Box().good())


def make_counter():
    n = 0

    def count_up():
        nonlocal n
        n += 1
        return n

    return count_up


show("클로저")
a, b = make_counter(), make_counter()
print(a(), a(), b())
print("a가 기억하는 이름과 값:", a.__code__.co_freevars, a.__closure__[0].cell_contents)

show("늦은 바인딩")
late = [lambda: i for i in range(3)]
fixed = [lambda i=i: i for i in range(3)]
print([f() for f in late], [f() for f in fixed])


def greet(name):
    return f"안녕, {name}"


print([f() for f in [partial(greet, n) for n in ["수진", "민호"]]])

show("확인 문제")
x = "전역"


def outer():
    x = "바깥"

    def show_x():
        print(x, end=" ")

    x = "바뀜"

    def change():
        x = "안쪽"

    change()
    show_x()


outer()
print(x)
