---
title: "Python 참·거짓 판정과 반복문: and·or, for…else"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 03"
summary: "조건에서 거짓으로 취급되는 값과 and·or가 돌려주는 값을 정리하고, for 문으로 순회할 때 주의할 점과 반복문의 else를 설명한다."
updatedAt: 2026-12-23
tags: ["Python", "조건식", "반복문"]
---

**참·거짓 판정**(truth value testing)은 `if`와 `while`의 조건에 놓인 값을 참이나 거짓으로 해석하는 규칙이다. Python에서는 `bool`이 아닌 값도 조건에 쓸 수 있다.

이 글은 어떤 값이 거짓으로 취급되는지, 그 규칙이 `and`와 `or`의 결과를 어떻게 정하는지 설명한다. 이어서 `for` 문이 원소를 꺼내는 방식과 `for…else`를 다룬다.

## 거짓으로 취급되는 값

다음 값은 거짓으로 취급되고, 나머지는 거의 모두 참이다.

| 종류 | 값 |
|---|---|
| 상수 | `None`, `False` |
| 0인 수 | `0`, `0.0` |
| 비어 있는 것 | `""`, `[]`, `()`, `{}`, `set()`, `range(0)` |

내용이 아니라 **비어 있는지**를 본다. 그래서 문자열 `"0"`과 `"False"`, 공백 하나 `" "`, 0이 든 리스트 `[0]`은 모두 참이다.

`if not items:`는 리스트가 비었는지 확인하는 흔한 표현이다. 다만 `items`가 `None`일 때도 참이 되므로, 둘을 구분해야 하면 `items is None`을 따로 검사한다.

## and와 or의 결과

`and`와 `or`는 `True`나 `False`가 아니라 **두 피연산자 중 하나**를 그대로 돌려준다.

- `x or y`: `x`가 참이면 `x`, 아니면 `y`
- `x and y`: `x`가 거짓이면 `x`, 아니면 `y`

| 식 | 결과 |
|---|---|
| `"" or "이름 없음"` | `'이름 없음'` |
| `3 and 5` | `5` |
| `[] and 5` | `[]` |

왼쪽만으로 결과가 정해지면 오른쪽은 실행하지 않는다. 이를 **단락 평가**(short-circuit evaluation)라고 한다. 오류가 날 수 있는 식을 오른쪽에 두고 왼쪽에서 먼저 걸러 낼 때 쓴다.

```python
items = []
items and items[0]        # []: items[0]은 실행되지 않는다
items[0]                  # IndexError: 첫 원소가 없다
```

### 기본값을 정할 때의 or

`or`로 기본값을 정하면 **0이나 빈 문자열을 일부러 넘긴 경우까지** 기본값으로 바뀐다.

```python
def with_or(limit=None):
    return limit or 10

def with_none(limit=None):
    return 10 if limit is None else limit

with_or(0)        # 10
with_none(0)      # 0
```

0이나 빈 값도 뜻이 있는 값이라면 `is None`으로 검사한다.

### 여러 값과 비교하기

`if key == "y" or "yes":`는 항상 참이다. `(key == "y") or "yes"`로 묶이고, 비어 있지 않은 문자열 `"yes"`가 참이기 때문이다. 여러 값 중 하나인지는 `in`으로 검사한다.

```python
key = "n"
bool(key == "y" or "yes")     # True
key in ("y", "yes")           # False
```

반면 비교 연산자는 이어 쓸 수 있다. `0 <= x < 10`은 `0 <= x and x < 10`과 같고, `x`는 한 번만 계산된다.

## for 문

`for` 문은 리스트, 문자열, `range`처럼 **원소를 하나씩 내주는 객체**에서 차례로 꺼내 이름에 대입한다. 정해진 횟수만큼 반복할 때는 0부터 `n - 1`까지 내주는 `range(n)`을 쓴다.

인덱스가 필요하면 `enumerate()`를, 여러 목록을 나란히 돌 때는 `zip()`을 쓴다.

```python
names = ["수진", "민호", "지아"]
scores = [90, 85]

list(enumerate(names, start=1))         # [(1, '수진'), (2, '민호'), (3, '지아')]
list(zip(names, scores))                # [('수진', 90), ('민호', 85)]
list(zip(names, scores, strict=True))   # ValueError: 길이가 다르다
```

`zip()`은 **짧은 쪽에 맞춰** 조용히 끝난다. 길이가 같아야 하는 데이터라면 `strict=True`로 어긋난 것을 알아낸다.

### 반복 변수

반복 변수는 회차마다 다음 원소로 다시 대입된다. 안에서 값을 바꾸어도 반복 횟수에는 영향이 없다. 반복이 끝난 뒤에는 이름이 사라지지 않고 마지막 값이 남는다.

```python
for i in range(3):
    print(i, end=" ")         # 출력: 0 1 2
    i += 10

i                             # 12
```

### 순회 중인 리스트 수정

리스트를 도는 동안 원소를 지우면 일부를 건너뛴다. `for` 문은 위치를 0, 1, 2로 늘려 가며 원소를 꺼내는데, 하나를 지우면 뒤의 원소가 한 칸씩 당겨지기 때문이다.

```python
nums = [1, 2, 2, 3]
for x in nums:
    if x == 2:
        nums.remove(x)

nums                          # [1, 2, 3]
```

| 위치 | 꺼낸 값 | 회차가 끝난 뒤의 리스트 |
|---:|---:|---|
| 0 | 1 | `[1, 2, 2, 3]` |
| 1 | 2 | `[1, 2, 3]` |
| 2 | 3 | `[1, 2, 3]` |

두 번째 2는 위치 1로 당겨졌지만 반복은 위치 2로 넘어갔다. 남길 원소로 새 리스트를 만들면 이런 일이 없다.

```python
nums = [1, 2, 2, 3]
[x for x in nums if x != 2]   # [1, 3]
```

딕셔너리와 집합은 도는 동안 크기가 바뀌면 `RuntimeError`가 발생한다.

## for…else

반복문 뒤에 붙인 **`else`**는 반복이 **`break` 없이 끝났을 때** 실행된다. 무언가를 찾다가 끝까지 찾지 못한 경우를 처리하기 좋다.

```python
def smallest_divisor(n):
    for d in range(2, n):
        if n % d == 0:
            break
    else:
        return None           # 끝까지 약수를 찾지 못했다
    return d

smallest_divisor(9)           # 3
smallest_divisor(7)           # None
smallest_divisor(2)           # None
```

| 반복이 끝난 이유 | `else` 실행 |
|---|---|
| 원소를 모두 꺼냈다 | 한다 |
| 꺼낼 원소가 처음부터 없었다 | 한다 |
| `break`를 만났다 | 하지 않는다 |

`continue`는 이번 회차만 끝내므로 `else`에 영향을 주지 않는다. `while` 문에도 같은 규칙의 `else`를 붙일 수 있다.

`break`는 자신을 둘러싼 가장 안쪽 반복문 하나만 끝낸다. 겹친 반복문을 한 번에 끝내려면 반복문을 함수로 옮기고 `return`을 쓰는 것이 가장 읽기 쉽다.

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```python
for word in ["", "0", "ab"]:
    for ch in word:
        if ch == "b":
            break
    else:
        print(word or "빈칸", end=" ")
```

`빈칸 0`이다. 빈 문자열은 꺼낼 문자가 없어 곧바로 `else`로 가고, `"" or "빈칸"`은 `빈칸`이다. `"0"`은 `b`가 없으므로 `else`를 실행하며, 비어 있지 않은 문자열이라 `0`이 그대로 출력된다. `"ab"`는 `b`에서 `break`를 만나 `else`를 건너뛴다.

</details>

[예제 코드 내려받기](./code/truth_loops.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
