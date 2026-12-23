---
title: "Python 스코프와 클로저: 이름을 찾는 순서"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 02"
summary: "함수 안에서 이름을 찾는 순서와 대입이 스코프를 정하는 규칙을 설명하고, 클로저가 값이 아니라 이름을 기억해서 생기는 결과를 다룬다."
updatedAt: 2026-12-23
tags: ["Python", "스코프", "클로저"]
---

**스코프**(scope)는 어떤 이름을 쓸 수 있는 코드의 범위다. **클로저**(closure)는 자신을 둘러싼 함수의 이름을 기억하는 함수로, 바깥 함수가 끝난 뒤에도 그 이름을 쓸 수 있다.

이 글은 같은 이름이 여러 곳에 있을 때 **어느 것을 읽는지** 설명하고, 클로저가 기억하는 것이 무엇인지 살펴본다.

## 이름을 찾는 순서

함수 안에서 이름을 읽으면 가까운 곳부터 찾는다. 앞 글자를 따서 LEGB라고 한다.

| 순서 | 스코프 | 이름이 만들어지는 곳 |
|---:|---|---|
| 1 | 지역(Local) | 지금 실행하는 함수 안 |
| 2 | 바깥 함수(Enclosing) | 이 함수를 감싸고 있는 함수 안 |
| 3 | 전역(Global) | 파일의 맨 바깥 |
| 4 | 내장(Built-in) | `len`, `print`처럼 Python이 제공하는 이름 |

어디에도 없으면 `NameError`가 난다. 전역에서 `list = [1, 2]`처럼 내장 이름을 다시 쓰면 3번에서 먼저 찾으므로, 그 뒤로 `list("ab")`를 부를 수 없게 된다.

### 스코프를 만드는 것

새 스코프는 함수와 클래스, 컴프리헨션이 만든다. `if`, `for`, `while`, `with`, `try`는 **만들지 않는다**. `if` 안에서 처음 대입한 이름도 `if`가 끝난 뒤에 그대로 쓸 수 있다.

클래스의 스코프는 특별하다. 클래스 안에 적은 이름은 메서드에서 바로 보이지 않으므로 `self.이름`이나 `클래스.이름`으로 읽어야 한다.

## 대입하면 지역 이름이 된다

함수 안 **어디에서든** 대입이 있으면 그 이름은 함수 전체에서 지역 이름이다. 실행 순서와는 관계가 없다.

```python
count = 0

def read():
    return count           # 대입이 없으므로 전역 count를 읽는다

def increase():
    count += 1             # 대입이 있으므로 count는 지역 이름이다

read()                     # 0
increase()                 # UnboundLocalError: 지역 count에 아직 값이 없다
```

`count += 1`은 먼저 `count`를 읽어야 하는데, 지역 이름 `count`에는 아직 아무것도 대입되지 않았다. 전역에 같은 이름이 있어도 찾아보지 않는다.

바깥의 이름에 대입하려면 미리 선언한다.

- **`global 이름`**: 전역의 이름에 대입한다.
- **`nonlocal 이름`**: 바깥 함수의 이름에 대입한다.

선언이 필요한 것은 **대입**할 때뿐이다. `box.append(1)`은 이름에 대입하는 것이 아니라 객체의 내용을 바꾸는 것이므로 선언 없이도 된다.

## 클로저

바깥 함수가 안쪽 함수를 돌려주면, 바깥 함수의 이름은 사라지지 않고 안쪽 함수와 함께 남는다.

```python
def make_counter():
    n = 0
    def count_up():
        nonlocal n
        n += 1
        return n
    return count_up

a = make_counter()
b = make_counter()
a(), a(), b()              # (1, 2, 1)
```

`make_counter()`를 부를 때마다 새로운 `n`이 생긴다. `a`와 `b`는 서로 다른 `n`을 기억하므로 따로 센다.

## 값이 아니라 이름을 기억한다

클로저는 만들 때의 값을 복사해 두지 않는다. **이름을 기억했다가 호출할 때 읽는다.** 이를 늦은 바인딩(late binding)이라고 한다. 반복문 안에서 함수를 만들 때 차이가 드러난다.

```python
late = [lambda: i for i in range(3)]
[f() for f in late]                    # [2, 2, 2]

fixed = [lambda i=i: i for i in range(3)]
[f() for f in fixed]                   # [0, 1, 2]
```

![두 방법에서 세 함수가 읽는 i를 비교한다.](./figures/late-binding.html)

첫 번째 목록의 세 함수는 하나의 `i`를 함께 읽는다. 호출할 때는 반복이 끝나 `i`가 2이므로 모두 2를 돌려준다.

두 번째는 [기본값이 함수를 정의할 때 만들어지는 것](/archive/python/03-functions/arguments)을 이용한다. `i=i`의 오른쪽은 그 회차의 `i`이고, 각 함수가 자기 기본값으로 따로 저장한다.

버튼마다 다른 동작을 연결하는 코드에서 "모든 버튼이 마지막 항목으로 동작한다"면 이 문제일 때가 많다. 인자를 미리 정해 두는 `functools.partial(함수, 값)`을 써도 된다.

```python
from functools import partial

def greet(name):
    return f"안녕, {name}"

buttons = [partial(greet, name) for name in ["수진", "민호"]]
buttons[0]()                           # '안녕, 수진'
```

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```python
x = "전역"

def outer():
    x = "바깥"
    def show():
        print(x, end=" ")
    x = "바뀜"
    def change():
        x = "안쪽"
    change()
    show()

outer()
print(x)
```

`바뀜 전역`이다. `show()`는 호출할 때 바깥 함수의 `x`를 읽으므로 `바깥`이 아니라 `바뀜`이 나온다. `change()`의 대입은 자기 지역 이름 `x`를 만들 뿐이라 `outer()`의 `x`에 영향을 주지 않는다. `outer()`의 대입도 지역 이름에 한 것이므로 전역 `x`는 그대로다.

</details>

[예제 코드 내려받기](./code/closures.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
