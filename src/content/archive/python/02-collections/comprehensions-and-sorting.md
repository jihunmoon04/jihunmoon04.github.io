---
title: "Python 컴프리헨션과 정렬: 변환, 조건, 정렬 기준"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 03"
summary: "컴프리헨션을 읽는 순서와 두 가지 if의 차이를 설명하고, key 함수로 정렬 기준을 정하는 방법과 안정 정렬의 쓰임을 정리한다."
updatedAt: 2026-12-23
tags: ["Python", "컴프리헨션", "정렬"]
---

**컴프리헨션**(comprehension)은 반복과 조건을 한 식에 적어 새 컬렉션을 만드는 문법이다. 원래 데이터는 바꾸지 않고, 원소를 고르거나 변환한 결과를 새로 만든다.

이 글은 컴프리헨션을 **어떤 순서로 읽는지** 설명하고, 만든 결과를 원하는 기준으로 정렬하는 방법으로 이어 간다.

## 읽는 순서

컴프리헨션은 앞의 식부터 적지만 실행은 `for`부터 한다.

```python
nums = [3, -1, 4, -5]
[n * 10 for n in nums if n > 0]     # [30, 40]
```

1. `for n in nums`: 원소를 하나씩 꺼낸다.
2. `if n > 0`: 조건이 거짓이면 이번 원소를 버린다.
3. `n * 10`: 남은 원소로 결과를 만든다.

다음 반복문과 같은 일을 한다.

```python
result = []
for n in nums:
    if n > 0:
        result.append(n * 10)
result                              # [30, 40]
```

괄호의 종류에 따라 만들어지는 것이 달라진다.

| 식 | 결과 |
|---|---|
| `[len(w) for w in ["a", "bb", "cc"]]` | `[1, 2, 2]` |
| `{len(w) for w in ["a", "bb", "cc"]}` | `{1, 2}` |
| `{w: len(w) for w in ["a", "bb"]}` | `{'a': 1, 'bb': 2}` |

소괄호를 쓰면 튜플이 아니라 값을 하나씩 만드는 **제너레이터 식**이 된다. `sum(n * n for n in nums)`처럼 함수의 인자로 바로 넘기면 중간 리스트를 만들지 않는다.

## 두 가지 if

`if`는 위치에 따라 뜻이 다르다.

| 위치 | 뜻 | 결과의 개수 |
|---|---|---|
| `for` 뒤 | 원소를 **고른다** | 줄어들 수 있다 |
| `for` 앞, `else`와 함께 | 값을 **바꾼다** | 그대로다 |

```python
[n for n in nums if n > 0]          # [3, 4]
[n if n > 0 else 0 for n in nums]   # [3, 0, 4, 0]
```

앞에 쓰는 것은 `A if 조건 else B`라는 식이므로 `else`를 뺄 수 없다.

## 겹친 for

`for`를 여러 번 쓰면 **왼쪽이 바깥 반복**이다. 반복문을 겹쳐 쓸 때와 순서가 같다.

```python
table = [[1, 2], [3, 4]]
[x for row in table for x in row]        # [1, 2, 3, 4]
[[x * 10 for x in row] for row in table] # [[10, 20], [30, 40]]
```

첫 줄은 이차원 리스트를 한 줄로 펴고, 둘째 줄은 모양을 유지한 채 값만 바꾼다. 겹친 `for`에 조건까지 붙어 한눈에 읽히지 않으면 일반 반복문이 낫다.

컴프리헨션의 반복 변수는 그 안에서만 쓰인다. 밖에 같은 이름이 있어도 값이 바뀌지 않는다.

```python
x = "그대로"
squares = [x * x for x in range(3)]
x                                   # '그대로'
```

## 정렬과 key

`sorted(목록)`은 정렬한 새 리스트를 돌려주고, `목록.sort()`는 리스트를 그 자리에서 바꾼다. 둘 다 **`key`**에 함수를 넘겨 정렬 기준을 정할 수 있다. `key` 함수는 원소마다 한 번씩 불리며, 원소 대신 그 결과를 비교한다.

```python
words = ["banana", "kiwi", "Apple"]
sorted(words)                       # ['Apple', 'banana', 'kiwi']
sorted(words, key=len)              # ['kiwi', 'Apple', 'banana']
sorted(["b", "A", "a", "B"])        # ['A', 'B', 'a', 'b']
sorted(["b", "A", "a", "B"], key=str.lower)     # ['A', 'a', 'b', 'B']
```

문자열은 문자 번호로 비교하므로 대문자가 모두 소문자보다 앞선다. 대소문자를 무시하려면 `key=str.lower`를 쓴다.

`min()`과 `max()`에도 같은 `key`를 쓸 수 있다. 빈 목록을 넘기면 `ValueError`가 나므로, 비어 있을 수 있다면 `default`를 정한다.

```python
max(words, key=len)                 # 'banana'
max([], default=0)                  # 0
```

## 여러 기준으로 정렬하기

튜플은 앞의 원소부터 차례로 비교한다. 그래서 `key`가 튜플을 돌려주면 첫째 기준이 같을 때 둘째 기준을 본다.

```python
people = [("수진", 90), ("민호", 85), ("지아", 90), ("도윤", 85)]
print(sorted(people, key=lambda p: (-p[1], p[0])))
```

점수가 높은 순서, 점수가 같으면 이름순으로 정렬한 결과는 다음과 같다.

```text
[('수진', 90), ('지아', 90), ('도윤', 85), ('민호', 85)]
```

숫자는 부호를 뒤집어 큰 것이 앞에 오게 할 수 있지만 문자열은 그럴 수 없다. 이때는 정렬을 나누어 한다.

### 안정 정렬

Python의 정렬은 **안정 정렬**(stable sort)이다. 기준이 같은 원소는 원래 순서를 지킨다. 그래서 **덜 중요한 기준부터** 차례로 정렬하면 여러 기준을 합친 결과가 된다. 점수는 낮은 순서, 이름은 거꾸로 정렬해 보자.

```python
step = sorted(people, key=lambda p: p[0], reverse=True)
step = sorted(step, key=lambda p: p[1])
step                                # [('민호', 85), ('도윤', 85), ('지아', 90), ('수진', 90)]
```

`reverse=True`도 기준이 같은 원소의 순서는 뒤집지 않는다. 정렬한 뒤 `[::-1]`로 뒤집으면 같은 원소의 순서까지 바뀌므로 결과가 다를 수 있다.

### 비교할 수 없는 값

`None`과 숫자처럼 크기를 비교할 수 없는 값이 섞이면 `TypeError`가 난다. `None`인지를 첫째 기준으로 두면 `None`끼리 뒤로 모인다.

```python
values = [3, None, 1]
sorted(values)                                  # TypeError: None과 정수는 비교할 수 없다
sorted(values, key=lambda v: (v is None, v))    # [1, 3, None]
```

`False`가 `True`보다 작으므로 숫자가 앞에 온다. 첫째 값이 다르면 둘째 값은 비교하지 않으므로 `None`과 숫자가 직접 비교되지 않는다.

<details>
<summary>확인 문제 · 두 식의 값은?</summary>

```python
rows = [["b", 2], ["a", 2], ["c", 1]]
[name for name, n in rows if n > 1]
[r[0] for r in sorted(rows, key=lambda r: r[1], reverse=True)]
```

차례로 `['b', 'a']`, `['b', 'a', 'c']`다. 첫 식은 `n`이 1보다 큰 행만 남기고 원래 순서를 지킨다. 둘째 식은 숫자가 큰 순서로 정렬하는데, 2로 같은 `b`와 `a`는 `reverse=True`여도 원래 순서를 유지한다.

</details>

[예제 코드 내려받기](./code/comprehensions.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
