"""특수 메서드와 property: 표현, 비교, 컬렉션, 검사"""


def show(title):
    print(f"\n[{title}]")


class Money:
    def __init__(self, amount):
        self.amount = amount

    def __repr__(self):
        return f"Money({self.amount!r})"

    def __str__(self):
        return f"{self.amount:,}원"

    def __add__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return Money(self.amount + other.amount)


show("__repr__과 __str__")
m = Money(12000)
print(m, [m], m + Money(500))
try:
    m + 1
except TypeError as e:
    print("TypeError:", e)


class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __eq__(self, other):
        if not isinstance(other, Point):
            return NotImplemented
        return (self.x, self.y) == (other.x, other.y)


class Cell(Point):
    def __hash__(self):
        return hash((self.x, self.y))


show("__eq__와 __hash__")
print(Point(1, 2) == Point(1, 2), Point(1, 2) == (1, 2), Point.__hash__)
print(len({Cell(1, 2), Cell(1, 2)}))
c = Cell(1, 2)
seen = {c}
c.x = 9
print("값을 바꾼 뒤:", c in seen, len(seen))


class Playlist:
    def __init__(self, *songs):
        self.songs = list(songs)

    def __len__(self):
        return len(self.songs)

    def __getitem__(self, i):
        return self.songs[i]


show("컬렉션처럼 동작하기")
p = Playlist("봄", "여름")
print(len(p), [s for s in p], "여름" in p, p[-1], bool(Playlist()))


class Rect:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    @property
    def width(self):
        return self._width

    @width.setter
    def width(self, value):
        if value <= 0:
            raise ValueError("너비는 0보다 커야 한다")
        self._width = value

    @property
    def area(self):
        return self.width * self.height


show("property")
r = Rect(3, 4)
r.width = 5
print(r.area)
for action in (lambda: setattr(r, "width", -1), lambda: setattr(r, "area", 10), lambda: Rect(0, 1)):
    try:
        action()
    except (ValueError, AttributeError) as e:
        print(f"{type(e).__name__}: {e}")
