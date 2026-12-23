---
title: "Python 클래스: 속성을 찾는 순서와 상속"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 01"
summary: "인스턴스 속성과 클래스 속성을 구분하고, 속성을 읽을 때 찾아가는 순서로 메서드 호출과 상속, super()의 동작을 설명한다."
updatedAt: 2026-12-23
tags: ["Python", "클래스", "속성", "상속"]
---

**클래스**(class)는 객체가 가질 데이터와 동작을 정의한 것이고, **인스턴스**(instance)는 클래스로 만든 객체다. 점(`.`)으로 읽고 쓰는 이름을 **속성**(attribute)이라고 한다. 메서드도 속성의 하나다.

이 글은 `객체.이름`을 읽을 때 **어디에서 찾는지**를 설명한다. 이 순서를 알면 클래스 속성의 공유, 메서드 호출, 상속이 하나의 규칙으로 설명된다.

## 인스턴스 속성과 클래스 속성

```python
class Animal:
    legs = 4                       # 클래스 속성

    def __init__(self, name):
        self.name = name           # 인스턴스 속성

    def describe(self):
        return f"{self.name}, 다리 {self.legs}개"

class Dog(Animal):
    sound = "멍"

    def speak(self):
        return f"{self.name}: {self.sound}"

d = Dog("코코")
```

- **인스턴스 속성**은 `self.name = …`처럼 객체에 대입해 만든다. 객체마다 따로 있다.
- **클래스 속성**은 클래스 본문에 적는다. 클래스에 하나만 있고 모든 인스턴스가 함께 읽는다.

`__init__`은 객체를 만든 직후에 불리는 메서드다. 첫 매개변수 `self`에는 방금 만든 객체가 들어온다.

## 속성을 찾는 순서

속성을 **읽을 때**는 인스턴스에서 시작해 클래스, 부모 클래스의 순서로 찾는다. 끝까지 없으면 `AttributeError`가 난다.

![읽을 속성을 골라 어디에서 찾는지 확인한다.](./figures/lookup.html)

속성에 **대입할 때**는 순서를 따르지 않고 인스턴스에 저장한다. 대입을 가로채는 [`property`](/archive/python/04-classes/special-methods)만 예외다. 클래스 속성과 같은 이름으로 대입하면 클래스 속성은 그대로이고, 그 인스턴스에서만 가려진다.

```python
d.legs = 3
d.legs                     # 3
Dog("보리").legs           # 4
del d.legs                 # 인스턴스 속성을 지우면
d.legs                     # 4: 다시 클래스 속성이 보인다
```

### 가변 클래스 속성

클래스 속성이 리스트라면 `append`는 대입이 아니라 **읽은 객체의 내용을 바꾸는 것**이다. 모든 인스턴스가 함께 쓰는 리스트가 바뀐다.

```python
class Bag:
    items = []                     # 모든 가방이 함께 쓴다

    def add(self, x):
        self.items.append(x)

a, b = Bag(), Bag()
a.add("책")
b.items                    # ['책']
```

객체마다 따로 가져야 하는 데이터는 `__init__`에서 `self.items = []`로 만든다. 클래스 속성은 모든 객체에 공통인 상수나 기본값에 쓴다.

## 메서드와 self

메서드는 클래스 속성으로 저장된 함수다. 인스턴스로 읽으면 그 인스턴스가 첫 인자로 자동으로 채워진다. 다음 두 줄은 같은 일을 한다.

```python
d.speak()                  # '코코: 멍'
Dog.speak(d)               # '코코: 멍'
```

`self`를 빠뜨리고 `def speak():`로 정의하면 호출할 때 `TypeError`가 난다. 넘긴 적 없는 인자를 받았다는 뜻의 메시지가 나오는데, 그 인자가 자동으로 들어간 인스턴스다.

첫 인자로 무엇을 받는지에 따라 메서드를 나눈다.

| 종류 | 첫 인자 | 쓰임 |
|---|---|---|
| 일반 메서드 | 인스턴스 `self` | 객체의 데이터를 읽고 바꾼다 |
| `@classmethod` | 클래스 `cls` | 객체를 만드는 다른 방법을 제공한다 |
| `@staticmethod` | 없음 | 클래스와 관련 있지만 데이터는 쓰지 않는 함수 |

```python
class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

    @classmethod
    def parse(cls, text):
        x, y = text.split(",")
        return cls(int(x), int(y))

Point.parse("3,5").y       # 5
```

`Point(…)` 대신 `cls(…)`를 쓰면 자식 클래스에서 불렀을 때 자식 클래스의 객체가 만들어진다.

## 상속과 super()

**상속**은 부모 클래스의 속성을 물려받는 것이다. 복사해 오는 것이 아니라 찾는 순서에 부모가 이어지는 것이다. 자식에 같은 이름을 정의하면 먼저 발견되므로 부모의 것을 대신한다. 이를 **재정의**(override)라고 한다.

재정의하면서 부모의 동작도 쓰려면 `super()`로 부른다.

```python
class Puppy(Dog):
    def __init__(self, name, months):
        super().__init__(name)
        self.months = months

    def speak(self):
        return super().speak() + "멍"

Puppy("콩", 3).speak()     # '콩: 멍멍'
```

`__init__`을 재정의하면서 `super().__init__(name)`을 빠뜨리면 `self.name`이 만들어지지 않는다. 오류는 나중에 `self.name`을 읽을 때 난다.

### 부모가 여럿일 때

부모가 여럿이면 찾는 순서를 한 줄로 정해 둔다. 이를 **MRO**(method resolution order)라고 하며 `__mro__`로 볼 수 있다.

```python
class Base: pass
class Left(Base): pass
class Right(Base): pass
class Both(Left, Right): pass

[c.__name__ for c in Both.__mro__]     # ['Both', 'Left', 'Right', 'Base', 'object']
```

공통 부모인 `Base`는 `Left`와 `Right`를 모두 지난 뒤에 나온다. `super()`는 정확히는 부모가 아니라 **이 순서의 다음 클래스**를 뜻한다. `Both` 객체로 실행하면 `Left` 안의 `super()`는 `Base`가 아니라 `Right`를 가리킨다.

### 타입 확인

`isinstance(d, Animal)`은 자식 클래스의 객체도 참이고, `type(d) is Animal`은 정확히 그 클래스일 때만 참이다. 상속을 고려하면 대개 `isinstance`가 알맞다.

```python
isinstance(d, Animal)      # True
type(d) is Animal          # False
```

## 밑줄로 시작하는 이름

Python에는 외부에서 읽지 못하게 막는 문법이 없다. 이름으로 의도를 알린다.

- **`_name`**: 내부에서만 쓴다는 약속이다. 막지는 않는다.
- **`__name`**: 클래스 안에서 `_클래스__name`으로 바뀐다. 자식 클래스가 우연히 같은 이름을 써서 덮어쓰는 것을 막는다.

```python
class Account:
    def __init__(self):
        self.__balance = 100

Account()._Account__balance     # 100
Account().__balance             # AttributeError: 바뀐 이름으로 저장되어 있다
```

이름만 바뀔 뿐 접근은 할 수 있으므로 비밀을 지키는 수단이 아니다. 보통은 밑줄 하나로 충분하다.

<details>
<summary>확인 문제 · 마지막 세 식의 값은?</summary>

```python
class Counter:
    total = 0

    def hit(self):
        self.total += 1

a, b = Counter(), Counter()
a.hit()
a.hit()
Counter.total = 10

a.total
b.total
Counter.total
```

차례로 `2`, `10`, `10`이다. `self.total += 1`은 `self.total = self.total + 1`이다. 오른쪽은 클래스 속성 0을 읽지만 왼쪽은 인스턴스에 저장하므로 `a`에만 속성이 생긴다. `b`에는 인스턴스 속성이 없어 클래스 속성을 읽는다. 전체 횟수를 세려면 `Counter.total += 1`로 써야 한다.

</details>

[예제 코드 내려받기](./code/attributes.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
