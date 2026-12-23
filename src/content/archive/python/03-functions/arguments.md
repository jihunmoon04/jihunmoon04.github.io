---
title: "Python 함수의 인자: 전달 방식과 기본값"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 01"
summary: "함수에 객체를 넘길 때 호출한 쪽에 영향을 주는 경우를 구분하고, 가변 기본값의 함정과 여러 인자를 받는 문법을 정리한다."
updatedAt: 2026-12-23
tags: ["Python", "함수", "인자", "기본값"]
---

**매개변수**(parameter)는 함수를 정의할 때 적는 이름이고, **인자**(argument)는 호출할 때 넘기는 객체다. 함수를 호출하면 매개변수가 인자로 넘긴 객체를 가리키게 된다.

이 글은 함수 안에서 한 일이 **호출한 쪽에 언제 영향을 주는지** 설명한다. 이어서 기본값이 만들어지는 시점과 여러 인자를 받는 방법을 다룬다.

## 인자 전달은 대입과 같다

매개변수에 인자를 연결하는 규칙은 [대입](/archive/python/01-names/names-and-objects)과 같다. 객체를 복사하지 않고 같은 객체를 가리킨다.

```python
def change(items):
    items.append(4)        # 넘겨받은 리스트의 내용을 바꾼다

def replace(items):
    items = [0]            # 이름 items만 다른 리스트로 옮긴다

nums = [1, 2, 3]
change(nums)
nums                       # [1, 2, 3, 4]
replace(nums)
nums                       # [1, 2, 3, 4]
```

| 함수 안에서 한 일 | 호출한 쪽 |
|---|---|
| 넘겨받은 객체의 내용을 바꾼다 | 바뀐 내용이 보인다 |
| 매개변수에 다른 객체를 대입한다 | 영향이 없다 |

숫자나 문자열은 불변이라 내용을 바꾸는 방법 자체가 없다. 결과를 돌려주려면 `return`을 쓴다.

넘겨받은 리스트를 바꾸는 함수라면 이름이나 설명에서 그 사실을 드러내는 것이 좋다. 바꿀 뜻이 없다면 `sorted(items)`처럼 새 객체를 만들어 쓴다.

## 가변 기본값

매개변수의 **기본값**은 함수를 호출할 때마다가 아니라 **`def`를 실행할 때 한 번** 만들어진다. 기본값이 리스트면 모든 호출이 그 리스트 하나를 함께 쓴다.

```python
def add(item, box=[]):
    box.append(item)
    return box

add("a")                   # ['a']
add("b")                   # ['a', 'b']: 앞의 호출에서 넣은 값이 남아 있다
```

기본값을 `None`으로 두고 함수 안에서 새로 만들면 호출마다 다른 리스트가 된다.

```python
def add(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box

add("a")                   # ['a']
add("b")                   # ['b']
```

같은 이유로 `def log(message, at=datetime.now())`의 `at`은 언제나 함수를 정의한 시각이다. 호출할 때의 값이 필요한 기본값은 모두 함수 안에서 만든다.

## 위치 인자와 키워드 인자

**위치 인자**는 순서로, **키워드 인자**는 `이름=값`으로 매개변수를 정한다. 위치 인자를 먼저 적어야 한다.

매개변수 목록에 `/`와 `*`를 넣으면 넘기는 방법을 제한할 수 있다.

```python
def resize(image, /, width, *, keep_ratio=True):
    return image, width, keep_ratio

resize("a.png", 100)                        # ('a.png', 100, True)
resize("a.png", width=100, keep_ratio=False)  # ('a.png', 100, False)
resize("a.png", 100, False)                 # TypeError: keep_ratio는 이름을 적어야 한다
```

| 위치 | 넘기는 방법 |
|---|---|
| `/` 앞 | 순서로만 |
| `/`와 `*` 사이 | 둘 다 |
| `*` 뒤 | 이름으로만 |

`True`나 `10`처럼 호출하는 줄만 보아서는 뜻을 알기 어려운 인자는 `*` 뒤에 두면 읽기 쉬워진다.

## 개수가 정해지지 않은 인자

매개변수 앞의 `*`는 남은 위치 인자를 **튜플**로, `**`는 남은 키워드 인자를 **딕셔너리**로 모은다. 관례로 `args`와 `kwargs`라는 이름을 쓴다.

```python
def show(first, *args, **kwargs):
    return first, args, kwargs

show(1)                          # (1, (), {})
show(1, 2, 3, color="red")       # (1, (2, 3), {'color': 'red'})
```

호출할 때 쓰면 반대로 **풀어서** 넘긴다.

```python
values = [1, 2]
options = {"color": "red"}
show(*values, **options)         # (1, (2,), {'color': 'red'})
show(values, options)            # ([1, 2], ({'color': 'red'},), {})
```

풀지 않은 둘째 줄은 리스트와 딕셔너리를 각각 인자 하나로 넘긴 것이다.

## 돌려주는 값

`return`이 없거나 값 없이 `return`만 쓰면 `None`을 돌려준다. `return a, b`는 값 두 개가 아니라 **튜플 하나**를 돌려주며, 받는 쪽에서 언패킹해 나눈다.

```python
def min_max(nums):
    return min(nums), max(nums)

min_max([3, 1, 2])               # (1, 3)
low, high = min_max([3, 1, 2])
```

어떤 경로에서는 값을 돌려주고 어떤 경로에서는 `return`을 빠뜨리면, 그 경로에서만 `None`이 나온다. 조건문이 있는 함수는 모든 경로가 무엇을 돌려주는지 확인한다.

<details>
<summary>확인 문제 · 네 번의 호출이 돌려주는 값은?</summary>

```python
def collect(x, acc=[], *, reset=False):
    if reset:
        acc = []
    acc.append(x)
    return acc

r1 = list(collect(1))
r2 = list(collect(2))
r3 = list(collect(3, reset=True))
r4 = list(collect(4))
```

차례로 `[1]`, `[1, 2]`, `[3]`, `[1, 2, 4]`다. `reset=True`일 때의 `acc = []`는 이름 `acc`만 새 리스트로 옮긴다. 함께 쓰는 기본값 리스트는 비워지지 않으므로 네 번째 호출은 `[1, 2]`에 이어서 4를 더한다. `list()`로 감싼 것은 호출할 때마다 그 시점의 내용을 남기기 위해서다.

</details>

[예제 코드 내려받기](./code/arguments.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
