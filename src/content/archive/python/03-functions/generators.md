---
title: "Python 이터레이터와 제너레이터: 값을 하나씩 만들기"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 04"
summary: "for 문이 값을 꺼내는 과정을 이터레이터로 설명하고, yield를 만난 함수가 멈추고 이어지는 방식과 지연 계산의 주의할 점을 정리한다."
updatedAt: 2026-12-23
tags: ["Python", "이터레이터", "제너레이터", "yield"]
---

**이터레이터**(iterator)는 `next()`를 부를 때마다 다음 값을 하나씩 내주는 객체다. **제너레이터**(generator)는 `yield`를 쓴 함수로 간단히 만드는 이터레이터다. 값을 미리 모두 만들지 않고 **달라고 할 때 하나씩** 만든다.

이 글은 `for` 문이 값을 꺼내는 과정에서 출발해, `yield`를 만난 함수가 어디에서 멈추고 어디에서 이어지는지 설명한다.

## for 문이 값을 꺼내는 과정

| 용어 | 뜻 | 예 |
|---|---|---|
| 이터러블(iterable) | `iter()`로 이터레이터를 얻을 수 있는 객체 | 리스트, 문자열, 딕셔너리, `range` |
| 이터레이터(iterator) | `next()`로 값을 꺼내며 **어디까지 꺼냈는지** 기억하는 객체 | 제너레이터, `zip()`, 열린 파일 |

`for` 문은 먼저 `iter()`로 이터레이터를 얻고, `StopIteration`이 날 때까지 `next()`를 되풀이한다. 직접 해 보면 다음과 같다.

```python
it = iter(["a", "b"])
next(it)                   # 'a'
next(it)                   # 'b'
next(it)                   # StopIteration
```

리스트는 `iter()`를 부를 때마다 새 이터레이터를 만들어 주므로 여러 번 돌 수 있다. 이터레이터는 자기 위치가 하나뿐이라 끝까지 꺼내면 다시 쓸 수 없다.

## yield

함수 안에 `yield`가 있으면 그 함수를 불러도 **본문이 실행되지 않고** 제너레이터 객체가 나온다. `next()`를 부르면 본문을 실행하다가 `yield`에서 값을 내주고 멈춘다. 다음 `next()`는 멈춘 자리의 바로 다음부터 이어서 실행한다.

![next()를 부를 때마다 본문의 어느 부분이 실행되는지 확인한다.](./figures/yield-steps.html)

`return`은 함수를 끝내지만 `yield`는 함수를 잠시 멈춘다. 멈춘 동안 지역 이름의 값은 그대로 남는다.

```python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

list(countdown(3))         # [3, 2, 1]
```

`list()`, `sum()`, `for` 문처럼 이터러블을 받는 곳이면 어디든 제너레이터를 넘길 수 있다.

## 필요한 만큼만 계산하기

값을 달라고 할 때 만드는 방식을 **지연 계산**(lazy evaluation)이라고 한다. 두 가지 장점이 있다.

- 모든 값을 메모리에 담지 않는다. 큰 파일을 한 줄씩 처리할 때 좋다.
- 끝까지 계산하지 않아도 된다. 끝이 없는 수열도 다룰 수 있다.

```python
from itertools import islice

def naturals():
    n = 1
    while True:
        yield n
        n += 1

list(islice(naturals(), 5))                       # [1, 2, 3, 4, 5]
next(n for n in naturals() if n * n > 200)        # 15
```

`islice()`는 앞에서부터 정해진 개수만 꺼낸다. 둘째 줄처럼 소괄호로 쓴 컴프리헨션을 **제너레이터 식**이라고 하며, 조건에 맞는 첫 값을 찾으면 더 계산하지 않는다.

```python
sum(n * n for n in range(1, 4))                   # 14
```

함수의 인자가 제너레이터 식 하나뿐이면 괄호를 겹쳐 쓰지 않아도 된다.

## yield from

다른 이터러블의 값을 차례로 모두 내줄 때는 `yield from`을 쓴다. `for x in items: yield x`를 줄인 것이다. 깊이를 모르는 구조를 펼칠 때 편하다.

```python
def flatten(items):
    for item in items:
        if isinstance(item, list):
            yield from flatten(item)
        else:
            yield item

list(flatten([1, [2, [3, 4]], 5]))                # [1, 2, 3, 4, 5]
```

`flatten(item)`만 쓰면 제너레이터를 만들기만 하고 아무 값도 꺼내지 않는다.

## 주의할 점

### 한 번만 쓸 수 있다

제너레이터를 두 번 돌면 두 번째에는 아무것도 나오지 않는다. **오류도 나지 않으므로** 알아차리기 어렵다.

```python
squares = (n * n for n in range(3))
sum(squares)               # 5
sum(squares)               # 0: 이미 모두 꺼냈다
```

여러 번 써야 하면 `list()`로 바꾸어 담아 둔다. `zip()`, `map()`, `filter()`의 결과도 이터레이터이므로 마찬가지다.

### 실행이 늦어진다

본문은 처음 값을 꺼낼 때 시작하므로, 함수를 부른 줄이 아니라 **값을 꺼내는 줄에서** 오류가 난다.

```python
def read_scores(scores):
    if not scores:
        raise ValueError("빈 목록")
    for s in scores:
        yield s

gen = read_scores([])      # 아직 아무 일도 일어나지 않는다
next(gen)                  # ValueError: 여기서 처음 실행된다
```

같은 이유로 파일을 연 `with` 안에서 제너레이터를 만들고 `with` 밖에서 꺼내면, 읽으려는 순간에는 파일이 이미 닫혀 있다. 값을 모두 꺼내는 일까지 `with` 안에서 끝낸다.

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```python
def numbers():
    print("시작", end=" ")
    for n in [1, 2, 3]:
        print(f"만듦{n}", end=" ")
        yield n

gen = (n * 10 for n in numbers() if n > 1)
print("준비", end=" ")
print(next(gen))
print(list(gen))
```

첫 줄은 `준비 시작 만듦1 만듦2 20`, 둘째 줄은 `만듦3 [30]`이다. 제너레이터를 만드는 것만으로는 본문이 실행되지 않으므로 `준비`가 먼저 나온다. `next(gen)`은 조건에 맞는 값이 나올 때까지 1과 2를 꺼내고 멈춘다. 나머지인 3은 `list(gen)`이 이어서 꺼낸다.

</details>

[예제 코드 내려받기](./code/generators.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
