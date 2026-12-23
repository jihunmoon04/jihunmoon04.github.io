---
title: "Python 타입 힌트와 pytest"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 02"
summary: "타입 힌트가 하는 일과 하지 않는 일을 구분하고, 자주 쓰는 표기와 pytest로 동작을 확인하는 방법을 설명한다."
updatedAt: 2026-12-23
tags: ["Python", "타입 힌트", "pytest", "테스트"]
---

**타입 힌트**(type hint)는 매개변수와 반환값에 어떤 타입을 기대하는지 적어 두는 표기다. **테스트**(test)는 코드를 실제로 실행해 결과가 기대와 같은지 확인하는 코드다.

이 글은 실행하기 전에 잘못을 찾는 타입 검사와, 실행해서 잘못을 찾는 테스트를 차례로 다룬다. 둘은 찾아내는 문제가 다르므로 함께 쓴다.

## 타입 힌트는 실행을 막지 않는다

Python은 실행할 때 타입 힌트를 검사하지 않는다. 다음 코드는 오류 없이 돌아가고 엉뚱한 결과를 낸다.

```python
def double(n: int) -> int:
    return n * 2

double("ab")               # 'abab'
```

잘못을 찾는 것은 **타입 검사기**(type checker)라는 별도의 프로그램이다. `mypy`나 편집기에 들어 있는 검사기가 코드를 실행하지 않고 읽어서 알려 준다.

```text
error: Argument 1 to "double" has incompatible type "str"; expected "int"  [arg-type]
```

검사기는 적어 둔 타입을 믿고 확인할 뿐이다. 파일이나 네트워크에서 온 데이터가 정말 그 타입인지는 실행해 봐야 알 수 있으므로, 프로그램 **바깥에서 들어온 값은 직접 확인**해야 한다.

## 자주 쓰는 표기

| 표기 | 뜻 |
|---|---|
| `int`, `str`, `Item` | 해당 타입이나 그 자식 클래스 |
| `list[str]` | 문자열의 리스트 |
| `dict[str, int]` | 키가 문자열, 값이 정수인 딕셔너리 |
| `tuple[str, int]` | 문자열과 정수, 두 개짜리 튜플 |
| `tuple[int, ...]` | 길이가 정해지지 않은 정수 튜플 |
| `str \| None` | 문자열이거나 `None` |
| `Iterable[int]` | 정수를 하나씩 내주는 모든 객체 |
| `Callable[[int], str]` | 정수를 받아 문자열을 돌려주는 함수 |
| `Literal["asc", "desc"]` | 적어 둔 값 중 하나 |
| `Any` | 아무것이나. **검사를 끈다** |

`Iterable`과 `Callable`은 `collections.abc`에서, `Literal`과 `Any`는 `typing`에서 가져온다.

매개변수에는 넓은 타입을, 반환값에는 구체적인 타입을 적으면 쓰기 편하다. 차례로 읽기만 하는 함수가 `list[int]`를 요구하면 튜플이나 제너레이터를 넘길 수 없지만, `Iterable[int]`라고 적으면 모두 받을 수 있다.

### None일 수 있는 값

타입 힌트가 가장 자주 잡아 주는 실수는 `None`을 확인하지 않는 것이다.

```python
def find(users: dict[int, str], key: int) -> str | None:
    return users.get(key)

find({}, 1).upper()        # AttributeError: None에는 upper()가 없다
```

검사기는 실행하기 전에 `Item "None" of "str | None" has no attribute "upper"`라고 알려 준다. `None`인지 확인하면 그 아래에서는 `str`로 본다. 이를 **타입 좁히기**(narrowing)라고 한다.

```python
name = find({1: "suji"}, 1)
if name is not None:
    print(name.upper())    # 출력: SUJI
```

`str | None`은 "생략할 수 있는 인자"라는 뜻이 아니다. 생략할 수 있게 하려면 `name: str | None = None`처럼 기본값을 따로 적어야 한다.

### Protocol

**`Protocol`**은 상속 관계가 아니라 **필요한 메서드가 있는지**로 타입을 정한다.

```python
from typing import Protocol

class Speaker(Protocol):
    def speak(self) -> str: ...

class Robot:
    def speak(self) -> str:
        return "삐"

def greet(who: Speaker) -> str:
    return who.speak()

greet(Robot())             # '삐'
```

`Robot`은 `Speaker`를 상속하지 않았지만 `speak()`가 있으므로 검사를 통과한다. 데이터베이스를 쓰는 부분을 `Protocol`로 적어 두면, 테스트할 때 같은 메서드를 가진 간단한 객체로 바꿔 끼울 수 있다.

## pytest

**pytest**는 `test_`로 시작하는 파일에서 `test_`로 시작하는 함수를 찾아 실행한다. 예외 없이 끝나면 통과, `assert`가 거짓이거나 예외가 나면 실패다.

```python
# price.py
def discount(price: int, rate: float) -> int:
    if not 0 <= rate <= 1:
        raise ValueError(f"할인율은 0에서 1 사이여야 한다: {rate}")
    return round(price * (1 - rate))
```

```python
# test_price.py
import pytest
from price import discount

@pytest.mark.parametrize("price, rate, expected", [
    (1000, 0, 1000),
    (1000, 0.1, 900),
    (1000, 1, 0),
])
def test_discount(price, rate, expected):
    assert discount(price, rate) == expected

def test_rejects_invalid_rate():
    with pytest.raises(ValueError, match="할인율"):
        discount(1000, 1.5)
```

```text
> python -m pytest -q
....                                                                     [100%]
4 passed in 0.05s
```

- **`parametrize`**는 같은 테스트를 값만 바꾸어 여러 번 실행한다. 함수는 둘이지만 테스트는 네 개로 센다. 하나가 실패해도 나머지는 계속 실행한다.
- **`pytest.raises`**는 블록 안에서 그 예외가 **나야** 통과한다.

실패하면 비교한 값을 보여 준다. 기댓값을 일부러 800으로 적은 결과다.

```text
>       assert discount(1000, 0.1) == 800
E       assert 900 == 800
E        +  where 900 = discount(1000, 0.1)
```

### 픽스처

**픽스처**(fixture)는 테스트에 필요한 준비물이다. 테스트 함수의 **매개변수 이름**으로 적으면 pytest가 찾아서 넣어 준다. 자주 쓰는 것은 이미 들어 있다.

| 픽스처 | 넣어 주는 것 |
|---|---|
| `tmp_path` | 테스트마다 새로 만드는 빈 폴더 |
| `monkeypatch` | 환경 변수나 함수를 잠시 바꾸고 되돌리는 도구 |
| `capsys` | `print`로 출력한 내용 |

직접 만들 때는 `@pytest.fixture`를 붙인다. `yield` 앞이 준비, 뒤가 정리다.

```python
import sqlite3
import pytest

@pytest.fixture
def db():
    conn = sqlite3.connect(":memory:")
    yield conn
    conn.close()

def test_empty(db):
    assert db.execute("SELECT 1").fetchone() == (1,)
```

픽스처는 테스트마다 새로 만들어진다. 앞의 테스트가 남긴 데이터에 기대지 않으므로 어떤 순서로 실행해도 결과가 같다.

### 무엇을 테스트할까

- **경계값**: 0, 1, 빈 목록, 최댓값처럼 동작이 바뀌는 자리를 고른다.
- **실패하는 경우**: 잘못된 입력에 약속한 예외가 나는지 확인한다.
- **고친 버그**: 고치기 전에 실패하는 테스트를 먼저 만들면, 정말 고쳐졌는지 확인할 수 있고 다시 생기는 것도 막는다.

실수의 계산 결과는 `==` 대신 `pytest.approx()`로 비교한다. [실수의 오차](/archive/python/01-names/numbers-and-strings) 때문이다.

```python
0.1 + 0.2 == pytest.approx(0.3)     # True
```

<details>
<summary>확인 문제 · 잘못된 코드 셋 가운데 pytest가 실패로 알려 주는 것은?</summary>

```python
def test_a():
    with pytest.raises(ValueError):
        int("x")
        assert 1 == 2

def check_b():
    assert 1 == 2

def test_c():
    return 1 == 2
```

하나도 없다. `test_a`는 `int("x")`에서 예외가 나는 순간 블록을 벗어나므로 다음 줄의 `assert`가 실행되지 않고 통과한다. `check_b`는 이름이 `test_`로 시작하지 않아 찾지 않는다. `test_c`는 `assert`를 쓰지 않고 `False`를 돌려주었을 뿐이라 경고만 나오고 통과한다. `pytest.raises` 안에는 예외가 나야 하는 한 줄만 두고, 새 테스트는 한 번쯤 일부러 실패시켜 정말 검사하는지 확인한다.

</details>

[예제 코드 내려받기](./code/types_tests.zip) · 본문의 결과는 Python 3.14, pytest 9.2, mypy 2.5에서 실행해 확인했다.
