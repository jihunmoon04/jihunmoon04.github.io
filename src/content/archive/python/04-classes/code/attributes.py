"""클래스: 속성을 찾는 순서, 상속, super()"""


def show(title):
    print(f"\n[{title}]")


class Animal:
    legs = 4

    def __init__(self, name):
        self.name = name

    def describe(self):
        return f"{self.name}, 다리 {self.legs}개"


class Dog(Animal):
    sound = "멍"

    def speak(self):
        return f"{self.name}: {self.sound}"


class Puppy(Dog):
    def __init__(self, name, months):
        super().__init__(name)
        self.months = months

    def speak(self):
        return super().speak() + "멍"


def found_in(obj, name):
    """속성을 어디에서 찾았는지 알려 준다."""
    if name in vars(obj):
        return "인스턴스"
    for cls in type(obj).__mro__:
        if name in vars(cls):
            return cls.__name__
    return "없음"


show("속성을 찾는 순서")
d = Dog("코코")
for name in ["name", "sound", "legs", "describe", "__repr__", "color"]:
    print(f"d.{name}: {found_in(d, name)}")

show("대입은 인스턴스에")
d.legs = 3
print(d.legs, Dog("보리").legs, found_in(d, "legs"))
del d.legs
print(d.legs, found_in(d, "legs"))


class Bag:
    items = []

    def add(self, x):
        self.items.append(x)


show("가변 클래스 속성")
a, b = Bag(), Bag()
a.add("책")
print(b.items, a.items is b.items)

show("메서드와 self")
print(d.speak(), "/", Dog.speak(d), "/", Puppy("콩", 3).speak())


class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

    @classmethod
    def parse(cls, text):
        x, y = text.split(",")
        return cls(int(x), int(y))


class NamedPoint(Point):
    pass


print(type(NamedPoint.parse("3,5")).__name__)


class Base:
    def hello(self):
        return ["Base"]


class Left(Base):
    def hello(self):
        return ["Left"] + super().hello()


class Right(Base):
    def hello(self):
        return ["Right"] + super().hello()


class Both(Left, Right):
    def hello(self):
        return ["Both"] + super().hello()


show("부모가 여럿일 때")
print([c.__name__ for c in Both.__mro__])
print("super()로 이어 부른 순서:", Both().hello())


class Counter:
    total = 0

    def hit(self):
        self.total += 1


show("확인 문제")
a, b = Counter(), Counter()
a.hit()
a.hit()
Counter.total = 10
print(a.total, b.total, Counter.total)
