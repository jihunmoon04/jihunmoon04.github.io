---
title: "Python 데코레이터: 함수를 감싸는 함수"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 03"
summary: "데코레이터가 함수를 바꾸는 과정과 실행되는 시점을 설명하고, wraps와 인자를 받는 데코레이터, 여러 개를 겹칠 때의 순서를 정리한다."
updatedAt: 2026-12-23
tags: ["Python", "데코레이터", "함수"]
---

**데코레이터**(decorator)는 함수를 받아서 다른 함수를 돌려주는 함수다. 원래 함수의 코드를 고치지 않고 앞뒤에 할 일을 덧붙일 때 쓴다. 실행 시간을 재거나, 결과를 저장해 두거나, 권한을 확인하는 일이 대표적이다.

이 글은 `@`가 하는 일을 풀어서 설명하고, 덧붙인 코드가 **언제 실행되는지**를 정의할 때와 호출할 때로 나누어 살펴본다.

## @가 하는 일

함수도 객체이므로 인자로 넘기고 돌려받을 수 있다. 함수 위에 `@log`를 적는 것은 함수를 정의한 뒤 `add = log(add)`를 실행하는 것과 같다.

```python
def log(func):
    def wrapper(*args, **kwargs):
        print(f"{func.__name__} 시작")
        result = func(*args, **kwargs)
        print(f"{func.__name__} 끝")
        return result
    return wrapper

@log
def add(a, b):
    return a + b

print(add(1, 2))
```

출력은 다음과 같다.

```text
add 시작
add 끝
3
```

`@log` 다음부터 이름 `add`는 원래 함수가 아니라 `wrapper`를 가리킨다. 원래 함수는 `wrapper`가 `func`라는 이름으로 기억한다. [클로저](/archive/python/03-functions/closures)가 쓰이는 대표적인 곳이다.

`wrapper`에는 두 가지를 빠뜨리지 않아야 한다.

- **`*args, **kwargs`**: 어떤 인자든 그대로 넘긴다.
- **`return result`**: 빠뜨리면 원래 함수의 결과가 사라지고 `None`이 된다.

## 정의할 때와 호출할 때

데코레이터의 바깥쪽은 함수를 **정의할 때 한 번**, `wrapper`는 **호출할 때마다** 실행된다.

```python
def trace(func):
    print("감싸기")
    def wrapper():
        print("호출")
        return func()
    return wrapper

@trace
def hello():
    print("안녕")

print("정의 끝")
hello()
hello()
```

출력은 다음과 같다.

```text
감싸기
정의 끝
호출
안녕
호출
안녕
```

`hello()`를 한 번도 부르지 않아도 `감싸기`는 출력된다. 함수를 목록에 등록하는 데코레이터는 이 시점을 이용한다. 웹 프레임워크의 `@app.get("/")`이 그런 예다.

## functools.wraps

감싼 함수는 `wrapper`이므로 이름과 설명도 `wrapper`의 것이 된다. 오류 메시지나 문서에서 원래 이름을 찾을 수 없어 불편하다. `functools.wraps(func)`를 `wrapper`에 붙이면 원래 함수의 이름과 설명을 옮겨 준다.

```python
from functools import wraps

add.__name__               # 'wrapper'

def log(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper

@log
def multiply(a, b):
    return a * b

multiply.__name__          # 'multiply'
```

데코레이터를 만들 때는 항상 `@wraps(func)`를 붙인다고 기억하면 된다.

## 인자를 받는 데코레이터

`@repeat(3)`처럼 인자를 받으려면 함수가 한 겹 더 필요하다. `@` 뒤의 식을 먼저 계산하고, 그 결과를 데코레이터로 쓰기 때문이다.

```python
def repeat(times):                         # ① 인자를 받는다
    def decorator(func):                   # ② 함수를 받는다
        @wraps(func)
        def wrapper(*args, **kwargs):      # ③ 호출할 때 실행된다
            return [func(*args, **kwargs) for _ in range(times)]
        return wrapper
    return decorator

@repeat(3)
def word():
    return "야호"

word()                     # ['야호', '야호', '야호']
```

`@repeat(3)`은 `word = repeat(3)(word)`와 같다. `repeat(3)`이 ②를 돌려주고, ②가 함수를 받아 ③을 돌려준다.

인자가 없을 때도 `@repeat()`처럼 괄호가 필요하다. 괄호를 빼고 `@repeat`라고 쓰면 함수가 `times` 자리에 들어간다.

## 여러 개를 겹칠 때

데코레이터는 **함수에 가까운 것부터** 적용된다. 호출하면 바깥쪽인 맨 위의 것이 먼저 실행된다.

```python
def tag(name):
    def decorator(func):
        @wraps(func)
        def wrapper():
            return f"<{name}>{func()}</{name}>"
        return wrapper
    return decorator

@tag("b")
@tag("i")
def title():
    return "제목"

title()                    # '<b><i>제목</i></b>'
```

`title = tag("b")(tag("i")(title))`로 풀어 쓰면 순서가 분명해진다.

## 자주 쓰는 데코레이터

| 데코레이터 | 하는 일 |
|---|---|
| `@functools.cache` | 같은 인자로 부르면 저장해 둔 결과를 돌려준다 |
| `@property` | 메서드를 속성처럼 읽게 한다 |
| `@classmethod`, `@staticmethod` | 메서드가 첫 인자로 받는 것을 바꾼다 |
| `@dataclass` | 필드 선언으로 `__init__` 등을 만들어 준다 |
| `@contextlib.contextmanager` | 제너레이터를 `with`에 쓸 수 있게 한다 |

`@cache`는 인자를 딕셔너리의 키로 쓴다. 그래서 리스트처럼 [해시할 수 없는 값](/archive/python/02-collections/dicts-and-sets)을 넘기면 `TypeError`가 난다. 저장한 결과는 프로그램이 끝날 때까지 남으므로, 인자의 종류가 아주 많다면 개수를 제한하는 `@lru_cache(maxsize=1000)`을 쓴다.

```python
from functools import cache

@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

fib(80)                    # 23416728348467685
fib.cache_info().misses    # 81
```

계산한 횟수는 0부터 80까지 한 번씩, 모두 81번이다.

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```python
def shout(func):
    print("A", end=" ")
    def wrapper(text):
        print("B", end=" ")
        func(text + "!")
    return wrapper

@shout
def echo(text):
    print(text, end=" ")
    return text

r = echo("hi")
print(r)
```

`A B hi! None`이다. `A`는 `echo`를 정의할 때, `B`는 호출할 때 출력된다. `wrapper`가 `func(...)`의 결과를 돌려주지 않으므로, 원래 함수가 `return text`를 실행했어도 `r`은 `None`이다.

</details>

[예제 코드 내려받기](./code/decorators.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
