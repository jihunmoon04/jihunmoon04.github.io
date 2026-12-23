---
title: "Python 특수 메서드와 property"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 02"
summary: "출력, 비교, len() 같은 문법이 어떤 메서드를 부르는지 정리하고, 값이 같은 객체를 만들 때의 규칙과 property의 쓰임을 설명한다."
updatedAt: 2026-12-23
tags: ["Python", "특수 메서드", "property"]
---

**특수 메서드**(special method)는 `__len__`처럼 이름 앞뒤에 밑줄이 두 개씩 붙은 메서드다. 직접 부르기보다 `len(x)`나 `x == y` 같은 문법을 쓰면 Python이 대신 부른다.

이 글은 직접 만든 클래스의 객체가 **출력, 비교, 반복 같은 문법에 어떻게 반응하는지** 정하는 방법을 설명한다. 마지막에는 메서드를 속성처럼 읽게 하는 `property`를 다룬다.

## 문법과 메서드

| 문법 | 부르는 메서드 | 정의하지 않으면 |
|---|---|---|
| `repr(x)` | `__repr__` | `<…Money object at 0x…>`처럼 나온다 |
| `str(x)`, `print(x)` | `__str__` | `__repr__`을 쓴다 |
| `x == y` | `__eq__` | 같은 객체일 때만 참이다 |
| `x < y` | `__lt__` | `TypeError` |
| `x + y` | `__add__` | `TypeError` |
| `len(x)` | `__len__` | `TypeError` |
| `x[k]` | `__getitem__` | `TypeError` |
| `for v in x` | `__iter__` | `__getitem__`이 있으면 0부터 차례로 읽는다 |
| `k in x` | `__contains__` | 차례로 돌며 비교한다 |
| `if x:` | `__bool__` | `__len__`이 0이면 거짓, 둘 다 없으면 참 |
| `x()` | `__call__` | `TypeError` |

## __repr__과 __str__

- **`__repr__`**은 개발자를 위한 표현이다. 어떤 객체인지 알 수 있게, 가능하면 다시 만들 수 있는 코드 모양으로 쓴다.
- **`__str__`**은 사용자에게 보여 줄 표현이다.

```python
class Money:
    def __init__(self, amount):
        self.amount = amount

    def __repr__(self):
        return f"Money({self.amount!r})"

    def __str__(self):
        return f"{self.amount:,}원"

m = Money(12000)
print(m)                   # 출력: 12,000원
print([m])                 # 출력: [Money(12000)]
```

리스트나 딕셔너리는 안에 든 객체를 `__repr__`로 표시한다. 디버깅할 때 보는 것도 대부분 이쪽이므로, 하나만 정의한다면 **`__repr__`**이 먼저다.

## __eq__와 __hash__

`__eq__`를 정의하지 않으면 `==`는 같은 객체인지를 비교한다. 내용이 같을 때 같다고 하려면 직접 정의한다.

```python
class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __eq__(self, other):
        if not isinstance(other, Point):
            return NotImplemented
        return (self.x, self.y) == (other.x, other.y)

Point(1, 2) == Point(1, 2)     # True
Point(1, 2) == (1, 2)          # False
{Point(1, 2)}                  # TypeError: 해시할 수 없다
```

비교할 수 없는 상대에게는 `False`가 아니라 **`NotImplemented`**를 돌려준다. 그러면 Python이 상대 객체의 `__eq__`에도 물어보고, 양쪽 모두 답하지 않을 때 `False`로 정한다.

마지막 줄이 실패하는 까닭은 `__eq__`만 정의하면 `__hash__`가 없어지기 때문이다. [값이 같으면 해시도 같아야 한다](/archive/python/02-collections/dicts-and-sets)는 규칙을 지킬 수 없게 되므로 Python이 막아 둔다. 집합이나 딕셔너리의 키로 쓰려면 **비교에 쓴 값과 같은 값으로** 해시를 만든다.

```python
class Cell(Point):                 # __eq__은 Point에서 물려받는다
    def __hash__(self):
        return hash((self.x, self.y))

len({Cell(1, 2), Cell(1, 2)})  # 1
```

해시에 쓴 값은 이후에 바꾸면 안 된다. 바꾸면 집합 안에 있는데도 찾지 못한다.

```python
c = Cell(1, 2)
seen = {c}
c.x = 9
c in seen                      # False
```

이런 클래스는 바꿀 수 없게 만드는 것이 안전하다. [dataclass](/archive/python/04-classes/dataclasses)의 `frozen=True`가 `__eq__`와 `__hash__`까지 만들어 준다.

## 컬렉션처럼 동작하기

`__len__`과 `__getitem__`만 있어도 `len()`, 인덱스, 반복, `in`을 모두 쓸 수 있다.

```python
class Playlist:
    def __init__(self, *songs):
        self.songs = list(songs)

    def __len__(self):
        return len(self.songs)

    def __getitem__(self, i):
        return self.songs[i]

p = Playlist("봄", "여름")
len(p)                         # 2
[s for s in p]                 # ['봄', '여름']
"여름" in p                    # True
bool(Playlist())               # False
```

마지막 줄에 주의한다. `__len__`을 정의하면 비어 있는 객체는 [거짓으로 취급된다](/archive/python/01-names/truth-and-loops). `if playlist:`로 객체가 있는지 확인하는 코드는 빈 목록을 없는 것으로 다루게 된다. 있는지를 보려면 `is not None`을 쓴다.

## property

**`property`**는 메서드를 속성처럼 읽고 쓰게 한다. 괄호 없이 `r.area`로 읽으면 메서드가 실행된다.

```python
class Rect:
    def __init__(self, width, height):
        self.width = width             # 아래의 setter를 거친다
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

r = Rect(3, 4)
r.width = 5
r.area                         # 20
r.width = -1                   # ValueError: 대입할 때 검사한다
r.area = 10                    # AttributeError: setter가 없으면 읽기 전용이다
```

- **계산한 값**: `area`를 저장해 두면 너비를 바꿀 때 함께 고쳐야 한다. 읽을 때마다 계산하면 어긋나지 않는다.
- **검사**: 잘못된 값이 들어오는 순간에 막는다. 실제 값은 `_width`에 저장한다. setter 안에서 `self.width = value`라고 쓰면 자신을 끝없이 부른다.

`property`는 [속성을 찾는 순서](/archive/python/04-classes/attributes-and-inheritance)의 예외다. 클래스에 있지만 인스턴스 속성보다 먼저 쓰이고, 대입하면 인스턴스에 저장하는 대신 setter를 부른다.

처음에는 평범한 속성으로 두었다가, 검사가 필요해졌을 때 `property`로 바꾸어도 쓰는 쪽의 코드는 그대로다. 그래서 미리 `get_width()`, `set_width()`를 만들어 둘 필요가 없다.

읽는 데 오래 걸리거나 파일을 여는 일처럼 부담이 큰 일은 메서드로 남겨 둔다. 괄호가 없으면 가벼운 일이라고 생각하기 쉽기 때문이다.

<details>
<summary>확인 문제 · 네 번의 출력은?</summary>

```python
class Tag:
    def __init__(self, name):
        self.name = name

    def __repr__(self):
        return f"Tag({self.name})"

    def __eq__(self, other):
        return isinstance(other, Tag) and self.name.lower() == other.name.lower()

a, b = Tag("Py"), Tag("py")
print(a)
print(a == b, a is b)
print([a].index(b))
print(Tag.__hash__)
```

차례로 `Tag(Py)`, `True False`, `0`, `None`이다. `__str__`이 없으므로 `print`가 `__repr__`을 쓴다. `index()`는 `==`로 비교하므로 다른 객체인 `b`로도 `a`의 위치를 찾는다. `__eq__`만 정의했으므로 `__hash__`는 `None`이 되어 `Tag`를 집합에 넣을 수 없다.

</details>

[예제 코드 내려받기](./code/special_methods.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
