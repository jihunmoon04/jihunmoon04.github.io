---
title: "Python 예외 처리: 잡을 것과 넘길 것"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 01"
summary: "예외가 전파되는 과정과 try의 네 블록이 실행되는 조건을 정리하고, 어떤 예외를 어디에서 잡아야 하는지 설명한다."
updatedAt: 2026-12-23
tags: ["Python", "예외", "try"]
---

**예외**(exception)는 정상적으로 계속할 수 없는 상황을 알리는 객체다. 예외가 발생하면 그 자리에서 실행을 멈추고, 처리할 코드를 찾아 **함수를 부른 쪽으로 거슬러 올라간다**. 끝까지 처리하지 않으면 오류 메시지를 출력하고 프로그램이 끝난다.

이 글은 `try` 문의 각 블록이 언제 실행되는지 정리하고, **잡아야 할 예외와 넘겨야 할 예외**를 구분한다.

## try 문의 네 블록

- **`try`**: 예외가 날 수 있는 코드
- **`except`**: 지정한 예외가 났을 때 실행한다
- **`else`**: 예외가 나지 않았을 때 실행한다
- **`finally`**: 어떤 경우든 마지막에 실행한다

```python
def parse(text):
    try:
        n = int(text)
    except ValueError:
        print("숫자 아님", end=" ")
    else:
        print(f"값 {n}", end=" ")
    finally:
        print("끝", end=" ")

parse("3")                 # 출력: 값 3 끝
parse("삼")                # 출력: 숫자 아님 끝
parse(None)                # TypeError: 맞는 except가 없다
```

| 상황 | `except` | `else` | `finally` |
|---|---|---|---|
| 예외가 없다 | 건너뜀 | 실행 | 실행 |
| 맞는 `except`가 있다 | 실행 | 건너뜀 | 실행 |
| 맞는 `except`가 없다 | 건너뜀 | 건너뜀 | 실행한 뒤 예외가 바깥으로 나간다 |

세 번째 호출도 `끝`을 출력한 다음에 예외가 나간다. `try` 안에서 `return`을 만나도 `finally`를 실행하고 나서 돌아간다.

`else`가 있으면 `try` 안에 예외를 예상하는 줄만 남길 수 있다. 나머지까지 `try`에 넣으면, 예상하지 않은 곳에서 난 같은 종류의 예외까지 잡게 된다.

`finally` 안에서 `return`을 쓰면 나가던 예외가 사라진다. Python 3.14부터는 이런 코드에 `SyntaxWarning`을 낸다.

## 예외의 종류

예외는 클래스이고 상속 관계가 있다. `except`는 적은 클래스와 **그 자식까지** 잡는다.

```text
BaseException
├─ KeyboardInterrupt, SystemExit
└─ Exception
   ├─ ValueError ─ UnicodeDecodeError
   ├─ TypeError
   ├─ LookupError ─ IndexError, KeyError
   ├─ ArithmeticError ─ ZeroDivisionError
   └─ OSError ─ FileNotFoundError, PermissionError, TimeoutError
```

여러 `except`는 위에서부터 비교해 **처음 맞는 하나만** 실행한다. 그래서 자식을 먼저, 부모를 나중에 적는다. 여러 종류를 똑같이 처리할 때는 `except (KeyError, IndexError):`처럼 묶는다.

```python
def read(data, key):
    try:
        return data[key]
    except LookupError as e:
        return type(e).__name__

read({"a": 1}, "b")        # 'KeyError'
read([1, 2], 9)            # 'IndexError'
```

`as e`로 붙인 이름은 `except` 블록이 끝나면 지워진다. 나중에 써야 하면 다른 이름에 옮겨 둔다.

## 무엇을 잡을까

**어떻게 할지 정할 수 있는 예외만** 잡는다. 기본값을 쓰거나, 다시 시도하거나, 사용자에게 알리는 것처럼 할 일이 있을 때다. 할 일이 없으면 넘겨서 위쪽이 정하게 한다.

피해야 할 모양은 두 가지다.

```python
def bad(text):
    try:
        return int(txt)    # 이름을 잘못 적었다
    except Exception:
        pass               # 그 사실까지 숨긴다

bad("3")                   # None
```

- **모두 잡고 넘어가기**: 위 코드는 오타로 생긴 `NameError`까지 삼켜 `None`을 돌려준다. `ValueError`만 잡았다면 바로 드러났을 것이다.
- **`except:`만 쓰기**: `BaseException`을 모두 잡으므로 Ctrl+C로 보낸 `KeyboardInterrupt`까지 막는다.

프로그램의 가장 바깥에서 오류를 기록하고 계속 돌아야 하는 경우라면 `except Exception:`을 쓸 수 있다. 이때는 `logging.exception("…")`으로 발생한 위치까지 남긴다.

### 먼저 확인하기와 해 보고 잡기

파일이 있는지 확인한 뒤 열 수도 있고, 바로 열고 `FileNotFoundError`를 잡을 수도 있다. 확인과 실행 사이에 상황이 바뀔 수 있다면 **해 보고 잡는 쪽**이 안전하다. 파일은 확인한 직후에 다른 프로그램이 지울 수도 있다.

## 예외 일으키기

`raise`로 예외를 일으킨다. 메시지에는 **받은 값**을 함께 적어야 원인을 찾기 쉽다.

```python
def set_age(age):
    if age < 0:
        raise ValueError(f"나이는 0 이상이어야 한다: {age}")

set_age(-1)                # ValueError: 메시지에 -1이 나온다
```

`except` 안에서 `raise`만 쓰면 잡은 예외를 **그대로 다시** 일으킨다. 기록만 남기고 처리는 위쪽에 맡길 때 쓴다.

### 다른 예외로 바꾸기

설정을 읽는 함수라면 부르는 쪽은 "파일이 없다", "JSON이 잘못되었다"보다 "설정을 읽지 못했다"를 알고 싶을 것이다. 직접 만든 예외로 바꾸되, `from`으로 **원래 예외를 연결**해 둔다.

```python
import json

class ConfigError(Exception):
    """설정을 읽지 못했다."""

def load(text):
    try:
        return json.loads(text)
    except ValueError as e:
        raise ConfigError("설정 형식이 잘못되었다") from e

try:
    load("{")
except ConfigError as e:
    cause = type(e.__cause__).__name__

cause                      # 'JSONDecodeError'
```

처리하지 않으면 두 예외가 모두 출력되고, 그 사이에 "The above exception was the direct cause of the following exception"이라는 문장이 나온다. 오류 메시지를 읽을 때는 맨 아래의 예외부터 보고, 원인을 찾으려면 위로 올라간다.

직접 만드는 예외는 `Exception`을 상속한다. 부르는 쪽이 구분해서 처리할 필요가 있을 때 만들고, 그렇지 않으면 `ValueError` 같은 기존 예외로 충분하다.

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```python
def f(x):
    try:
        return 10 / x
    except TypeError:
        return "타입"
    finally:
        print("F", end=" ")

for v in [2, "a", 0]:
    try:
        print(f(v), end=" ")
    except ArithmeticError:
        print("산술", end=" ")
    else:
        print("정상", end=" ")
```

`F 5.0 정상 F 타입 정상 F 산술`이다. `return`이 있어도 `finally`가 먼저 실행되므로 `F`가 결과보다 앞에 나온다. `"a"`에서 난 `TypeError`는 `f` 안에서 처리되었으므로 바깥에서는 예외가 없는 것과 같다. 0으로 나눈 `ZeroDivisionError`는 `f`에 맞는 `except`가 없어 바깥으로 나가고, 부모인 `ArithmeticError`로 잡힌다.

</details>

[예제 코드 내려받기](./code/exceptions.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
