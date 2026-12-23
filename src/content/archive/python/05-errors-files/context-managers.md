---
title: "Python with 문과 컨텍스트 매니저"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 02"
summary: "with 문이 정리를 보장하는 방식을 설명하고, 클래스와 contextmanager로 직접 만드는 방법, 자주 쓰는 컨텍스트 매니저의 주의할 점을 정리한다."
updatedAt: 2026-12-23
tags: ["Python", "with", "컨텍스트 매니저"]
---

**컨텍스트 매니저**(context manager)는 `with` 블록에 들어갈 때 할 일과 나올 때 할 일을 정해 둔 객체다. 파일을 닫거나 잠금을 푸는 것처럼 **반드시 해야 하는 정리**를 맡긴다.

이 글은 `with`가 정리를 보장하는 방식을 설명하고, 직접 만드는 두 가지 방법과 이미 있는 것들을 쓸 때의 주의할 점을 다룬다.

## with가 하는 일

파일을 열면 운영체제의 자원을 쓰게 되므로 다 쓴 뒤에 닫아야 한다. 중간에 예외가 나도 닫으려면 `finally`가 필요하다.

```python
from pathlib import Path
Path("memo.txt").write_text("첫 줄\n둘째 줄\n", encoding="utf-8")

f = open("memo.txt", encoding="utf-8")
try:
    text = f.read()
finally:
    f.close()
```

`with`는 같은 일을 짧게 적는다. 블록이 정상적으로 끝나든, `return`으로 나가든, 예외가 나든 파일을 닫는다.

```python
with open("memo.txt", encoding="utf-8") as f:
    text = f.read()

f.closed                   # True
f.read()                   # ValueError: 닫힌 파일은 읽을 수 없다
```

`with`는 스코프를 만들지 않으므로 이름 `f`는 블록이 끝난 뒤에도 남는다. 하지만 파일은 이미 닫혀 있다. 필요한 내용은 블록 안에서 모두 읽어 둔다.

## 들어갈 때와 나올 때

컨텍스트 매니저는 특수 메서드 두 개를 가진 객체다.

- **`__enter__`**: 블록에 들어갈 때 불린다. 돌려준 값이 `as` 뒤의 이름에 대입된다.
- **`__exit__`**: 블록에서 나올 때 불린다. 예외가 났으면 그 정보를 인자로 받고, 없으면 모두 `None`을 받는다.

```python
class Section:
    def __init__(self, name):
        self.name = name

    def __enter__(self):
        print(f"<{self.name}>", end=" ")
        return self.name.upper()

    def __exit__(self, exc_type, exc, tb):
        print(f"</{self.name}>", end=" ")

with Section("a") as x:    # 출력: <a> A </a>
    print(x, end=" ")
```

`as`로 받는 것은 `Section` 객체가 아니라 **`__enter__`가 돌려준 값**이다. 여기서는 문자열 `A`다. 객체 자신이 필요하면 `return self`로 쓴다.

예외가 나면 `__exit__`을 실행한 다음 예외가 이어서 바깥으로 나간다. `__exit__`이 `True`를 돌려주면 예외가 거기서 사라진다. 정리만 할 목적이라면 아무것도 돌려주지 않는다.

## contextmanager로 만들기

`contextlib.contextmanager`를 쓰면 제너레이터 함수 하나로 만들 수 있다. **`yield` 앞이 들어갈 때, 뒤가 나올 때** 할 일이다. `yield`한 값이 `as`로 전달된다.

```python
import os
from contextlib import contextmanager

@contextmanager
def working_directory(path):
    before = os.getcwd()
    os.chdir(path)
    try:
        yield path
    finally:
        os.chdir(before)

os.mkdir("work")
start = os.getcwd()
with working_directory("work"):
    inside = os.path.basename(os.getcwd())

inside                     # 'work'
os.getcwd() == start       # True
```

블록 안에서 난 예외는 **`yield`가 있는 자리에서** 다시 발생한다. 그래서 `try`와 `finally`를 빠뜨리면 예외가 났을 때 뒤의 정리 코드가 실행되지 않는다.

```python
@contextmanager
def careless():
    print("준비", end=" ")
    yield
    print("정리", end=" ")

try:                       # 출력: 준비 예외
    with careless():
        raise ValueError
except ValueError:
    print("예외", end=" ")
```

`정리`가 출력되지 않았다. 정리를 보장하려고 쓰는 도구에서 정리가 빠진 셈이므로, `yield`는 항상 `try` 안에 둔다고 기억하면 된다.

## 여러 개를 함께 쓰기

쉼표로 이어 쓰면 왼쪽부터 들어가고 **반대 순서로** 나온다. 나중에 연 것이 먼저 연 것에 기대고 있을 수 있기 때문이다.

```python
with Section("a"), Section("b"):      # 출력: <a> <b> 본문 </b> </a>
    print("본문", end=" ")
```

길어지면 괄호로 묶어 여러 줄에 나누어 적을 수 있다.

## 자주 쓰는 컨텍스트 매니저

| 코드 | 나올 때 하는 일 |
|---|---|
| `open(…)` | 파일을 닫는다 |
| `threading.Lock()` 객체 | 잠금을 푼다 |
| `tempfile.TemporaryDirectory()` | 임시 폴더와 내용을 지운다 |
| `ThreadPoolExecutor()` | 맡긴 작업이 모두 끝날 때까지 기다린다 |
| `contextlib.suppress(예외)` | 지정한 예외를 무시한다 |
| `sqlite3.connect(…)` 객체 | 저장하거나 되돌린다. **연결은 닫지 않는다** |

마지막 줄이 특히 헷갈린다. SQLite 연결의 `with`는 예외가 없으면 변경을 저장(commit)하고, 예외가 나면 되돌린다(rollback). 연결은 그대로 열려 있다.

```python
import sqlite3
from contextlib import closing

db = sqlite3.connect(":memory:")
with db:
    db.execute("CREATE TABLE t (n)")
    db.execute("INSERT INTO t VALUES (1)")

db.execute("SELECT n FROM t").fetchone()      # (1,)
db.close()
```

연결까지 닫으려면 `closing()`으로 감싼다. `close()` 메서드가 있는 객체라면 무엇이든 `with`에 쓸 수 있게 해 준다.

```python
with closing(sqlite3.connect(":memory:")) as db:
    with db:
        db.execute("CREATE TABLE t (n)")

db.execute("SELECT 1")     # sqlite3.ProgrammingError: 닫힌 연결이다
```

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```python
@contextmanager
def step(name):
    print(f"{name}+", end=" ")
    try:
        yield
    except ValueError:
        print(f"{name}!", end=" ")
    finally:
        print(f"{name}-", end=" ")

with step("A"):
    with step("B"):
        raise ValueError
    print("도착", end=" ")
```

`A+ B+ B! B- 도착 A-`다. 예외는 안쪽 `step("B")`의 `yield` 자리에서 발생하고 거기서 처리된다. 제너레이터가 예외를 잡고 정상적으로 끝나면 `with`도 예외가 없었던 것으로 보므로 다음 줄로 이어진다. 바깥의 `A`는 예외를 만나지 않아 `A!`를 출력하지 않는다.

</details>

[예제 코드 내려받기](./code/context_managers.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
