---
title: "Python dataclass: 데이터를 담는 클래스"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 03"
summary: "dataclass가 필드 선언으로 만들어 주는 메서드를 확인하고, 가변 기본값, 검사, 바꿀 수 없는 객체를 다루는 방법을 설명한다."
updatedAt: 2026-12-23
tags: ["Python", "dataclass", "클래스"]
---

**dataclass**는 필드를 선언하면 `__init__`, `__repr__`, `__eq__`를 자동으로 만들어 주는 클래스다. **필드**(field)는 `이름: 타입`으로 적은 속성을 말한다. 동작보다 데이터를 담는 것이 주된 목적일 때 쓴다.

이 글은 무엇이 자동으로 만들어지는지 확인하고, 기본값과 `frozen` 같은 선택지를 언제 쓰는지 설명한다.

## 만들어지는 메서드

```python
from dataclasses import dataclass

@dataclass
class Item:
    name: str
    price: int
    count: int = 1

    @property
    def total(self):
        return self.price * self.count

a = Item("책", 12000)
a                              # Item(name='책', price=12000, count=1)
a == Item("책", 12000)         # True
Item("펜", 500, count=3).total # 1500
```

필드의 순서가 `__init__` 매개변수의 순서가 된다. 메서드와 `property`는 일반 클래스처럼 더 적으면 된다. `@dataclass`는 새로운 종류의 객체가 아니라, 평범한 클래스에 메서드를 덧붙이는 [데코레이터](/archive/python/03-functions/decorators)다.

**타입을 적지 않으면 필드가 아니다.** `count = 1`이라고만 쓰면 모든 객체가 함께 쓰는 클래스 속성이 된다.

적은 타입은 검사하지 않는다. 다음 코드는 오류 없이 실행된다.

```python
Item(name=123, price="비쌈")    # Item(name=123, price='비쌈', count=1)
```

## 기본값

기본값이 없는 필드는 기본값이 있는 필드보다 앞에 와야 한다. 함수의 매개변수와 같은 규칙이다.

리스트 같은 가변 객체를 기본값으로 적으면 클래스를 정의할 때 `ValueError`가 난다. 모든 객체가 [하나의 리스트를 함께 쓰는 실수](/archive/python/03-functions/arguments)를 막아 주는 것이다. **`field(default_factory=…)`**에 함수를 넘기면 객체를 만들 때마다 불러 새 값을 만든다.

```python
from dataclasses import field

@dataclass
class Order:
    id: int
    items: list[Item] = field(default_factory=list)

x, y = Order(1), Order(2)
x.items.append(a)
len(x.items), len(y.items)     # (1, 0)
```

`default_factory`에는 `list()`가 아니라 괄호 없는 `list`를 넘긴다. 결과가 아니라 **부를 함수**가 필요하기 때문이다.

필드가 많아 순서로 넘기면 헷갈릴 때는 `@dataclass(kw_only=True)`로 이름을 반드시 적게 한다. 이때는 기본값이 있는 필드와 없는 필드의 순서도 자유롭다.

## 검사와 계산: __post_init__

자동으로 만든 `__init__`은 값을 저장한 뒤 **`__post_init__`**을 부른다. 값을 검사하거나 다른 필드로부터 계산할 때 쓴다.

```python
@dataclass
class Period:
    start: int
    end: int
    length: int = field(init=False)

    def __post_init__(self):
        if self.end < self.start:
            raise ValueError("끝이 시작보다 빠르다")
        self.length = self.end - self.start

Period(3, 10)                  # Period(start=3, end=10, length=7)
Period(10, 3)                  # ValueError: 만들 때 막는다
```

`field(init=False)`인 필드는 인자로 받지 않는다. 검사는 만들 때 한 번만 하므로, 나중에 `p.end = 0`처럼 바꾸면 걸러 내지 못하고 `length`도 그대로다. 만든 뒤에 값이 어긋나면 안 된다면 다음의 `frozen`을 함께 쓴다.

## 바꿀 수 없는 객체: frozen

`@dataclass(frozen=True)`는 필드에 다시 대입하는 것을 막는다. 바꿀 수 없으므로 `__hash__`도 만들어 주어 **딕셔너리의 키나 집합의 원소**로 쓸 수 있다.

```python
from dataclasses import FrozenInstanceError, replace

@dataclass(frozen=True)
class Point:
    x: int
    y: int = 0

p = Point(1, 2)
p.x = 5                        # FrozenInstanceError: 대입할 수 없다
{Point(1, 2), Point(1, 2)}     # {Point(x=1, y=2)}
replace(p, x=5)                # Point(x=5, y=2)
```

값이 다른 객체가 필요하면 `replace()`로 일부만 바꾼 **새 객체**를 만든다.

| | `@dataclass` | `@dataclass(frozen=True)` |
|---|---|---|
| 필드에 대입 | 가능 | `FrozenInstanceError` |
| `==` | 필드의 값으로 비교 | 필드의 값으로 비교 |
| 집합의 원소로 쓰기 | 불가능 | 모든 필드가 해시 가능하면 가능 |

`frozen`이 막는 것은 **대입**이다. 필드가 리스트면 `append`로 내용을 바꿀 수 있고, 해시할 수도 없다. 끝까지 바뀌지 않게 하려면 리스트 대신 튜플을 쓴다.

## 다른 선택지

- **`order=True`**: 필드를 선언한 순서대로 비교하는 `<`, `>` 등을 만든다. 튜플의 비교와 같다.
- **`slots=True`**: 선언하지 않은 속성에 대입하면 오류를 낸다. 오타로 새 속성이 생기는 것을 막고 메모리도 덜 쓴다.
- **`asdict(객체)`**: 안쪽 dataclass까지 딕셔너리로 바꾼다. JSON으로 저장할 때 쓴다.

```python
from dataclasses import asdict

asdict(x)                      # {'id': 1, 'items': [{'name': '책', 'price': 12000, 'count': 1}]}
```

## 무엇으로 담을까

| 방법 | 어울리는 경우 |
|---|---|
| 튜플 | 잠깐 묶어서 바로 언패킹할 때 |
| 딕셔너리 | 키가 실행 중에 정해지거나 JSON을 그대로 다룰 때 |
| dataclass | 필드가 정해져 있고 이름과 메서드가 필요할 때 |
| 일반 클래스 | 데이터보다 동작과 내부 상태가 중심일 때 |

딕셔너리는 키를 잘못 적어도 읽을 때까지 드러나지 않는다. 같은 모양의 딕셔너리를 여러 함수에 넘기고 있다면 dataclass로 바꿀 때다.

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```python
@dataclass(frozen=True)
class Team:
    name: str
    members: list = field(default_factory=list)

t = Team("A")
u = replace(t, name="B")
u.members.append("수진")
print(t.members, t == u)
```

`['수진'] False`다. `replace()`는 새 객체를 만들지만 필드의 값은 복사하지 않고 그대로 옮긴다. `t`와 `u`가 같은 리스트를 함께 가리키므로 `u`에서 더한 이름이 `t`에서도 보인다. `frozen`은 필드에 대입하는 것만 막는다. 이름이 다르므로 `t == u`는 거짓이다.

</details>

[예제 코드 내려받기](./code/dataclass_demo.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
