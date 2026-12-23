"""dataclass: 자동으로 만들어지는 메서드, 기본값, frozen"""
from dataclasses import FrozenInstanceError, asdict, dataclass, field, replace


def show(title):
    print(f"\n[{title}]")


@dataclass
class Item:
    name: str
    price: int
    count: int = 1

    @property
    def total(self):
        return self.price * self.count


show("만들어지는 메서드")
a = Item("책", 12000)
print(a, a == Item("책", 12000), Item("펜", 500, count=3).total)
print("타입은 검사하지 않는다:", Item(name=123, price="비쌈"))


@dataclass
class Order:
    id: int
    items: list[Item] = field(default_factory=list)


show("가변 기본값")
try:
    @dataclass
    class Wrong:
        items: list = []
except ValueError as e:
    print("ValueError:", e)
x, y = Order(1), Order(2)
x.items.append(a)
print(len(x.items), len(y.items))
print(asdict(x))


@dataclass
class Period:
    start: int
    end: int
    length: int = field(init=False)

    def __post_init__(self):
        if self.end < self.start:
            raise ValueError("끝이 시작보다 빠르다")
        self.length = self.end - self.start


show("__post_init__")
print(Period(3, 10))
try:
    Period(10, 3)
except ValueError as e:
    print("ValueError:", e)


@dataclass(frozen=True, order=True)
class Point:
    x: int
    y: int = 0


show("frozen")
p = Point(1, 2)
try:
    p.x = 5
except FrozenInstanceError as e:
    print("FrozenInstanceError:", e)
print({Point(1, 2), Point(1, 2)}, replace(p, x=5), sorted([Point(2, 1), Point(1, 9), Point(1, 2)]))


@dataclass(slots=True)
class Slim:
    width: int


show("slots")
s = Slim(3)
try:
    s.widht = 5
except AttributeError as e:
    print("AttributeError:", e)


@dataclass(frozen=True)
class Team:
    name: str
    members: list = field(default_factory=list)


show("확인 문제")
t = Team("A")
u = replace(t, name="B")
u.members.append("수진")
print(t.members, t == u)
try:
    hash(t)
except TypeError as e:
    print("TypeError:", e)
