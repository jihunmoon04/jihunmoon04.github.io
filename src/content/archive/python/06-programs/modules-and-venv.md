---
title: "Python 모듈과 가상환경: import가 하는 일"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 01"
summary: "import가 파일을 찾고 실행하는 과정을 설명하고, 패키지를 실행하는 방법과 자주 만나는 import 오류, 가상환경을 정리한다."
updatedAt: 2026-12-23
tags: ["Python", "모듈", "패키지", "가상환경"]
---

**모듈**(module)은 다른 코드에서 가져다 쓸 수 있는 `.py` 파일이고, **패키지**(package)는 모듈을 담은 폴더다. **가상환경**(virtual environment)은 프로젝트마다 설치한 외부 패키지를 따로 보관하는 폴더다.

이 글은 `import`를 만났을 때 **무엇이 실행되고 어디에서 파일을 찾는지** 설명한다. 이 두 가지를 알면 대부분의 import 오류를 스스로 고칠 수 있다.

## import가 하는 일

모듈을 처음 가져오면 Python은 그 파일을 **처음부터 끝까지 한 번 실행**하고, 만들어진 이름을 모듈 객체에 담는다. 두 번째부터는 저장해 둔 모듈 객체를 돌려줄 뿐 다시 실행하지 않는다.

```python
# settings.py
print("settings 실행")
debug = False

def turn_on():
    global debug
    debug = True
```

```python
import settings            # 출력: settings 실행
import settings            # 아무것도 출력되지 않는다
```

여러 파일이 같은 모듈을 가져와도 모듈 객체는 하나다. 그래서 한 곳에서 바꾼 `settings.debug`가 다른 곳에서도 보인다. 실행 중에 파일을 고쳐도 프로그램을 다시 시작하기 전에는 반영되지 않는다.

### import와 from import

- `import settings`는 이름 `settings`를 모듈에 연결한다. `settings.debug`를 읽을 때마다 모듈에서 찾는다.
- `from settings import debug`는 **그 시점의 객체**에 이름 `debug`를 연결한다. 이후 모듈에서 `debug`에 다른 값을 대입해도 따라가지 않는다.

```python
from settings import debug, turn_on

turn_on()
debug                      # False: 가져올 때의 값이다
settings.debug             # True
```

[이름과 객체](/archive/python/01-names/names-and-objects)에서 본 대입의 규칙 그대로다. 실행 중에 바뀌는 값은 `모듈.이름`으로 읽는다.

## 직접 실행할 때와 가져올 때

모듈에는 `__name__`이라는 이름이 있다. 파일을 직접 실행하면 `"__main__"`, 다른 곳에서 가져오면 모듈의 이름이 들어간다. 이를 이용해 **직접 실행할 때만** 할 일을 구분한다.

```python
# report.py
def make(n):
    return f"보고서 {n}"

if __name__ == "__main__":
    print(make(1))
```

```python
import report              # 아무것도 출력되지 않는다
report.make(2)             # '보고서 2'
report.__name__            # 'report'
```

터미널에서 `python report.py`로 실행하면 `보고서 1`이 출력된다. 이 구분이 없으면 함수 하나를 가져오려다 프로그램 전체가 실행된다.

## 모듈을 찾는 순서

`import`는 `sys.path`에 적힌 폴더를 차례로 찾는다. 순서는 대략 다음과 같다.

1. 실행한 `.py` 파일이 있는 폴더 (`python -m`으로 실행하면 현재 작업 폴더)
2. 표준 라이브러리
3. 설치한 외부 패키지 (`site-packages`)

내 폴더가 가장 먼저이므로, 표준 라이브러리와 **같은 이름의 파일**을 만들면 그 파일을 대신 가져온다. `random.py`라는 연습 파일을 만들어 두면 같은 폴더의 다른 코드에서 `random.randint()`를 쓸 수 없게 된다.

```text
AttributeError: module 'random' has no attribute 'randint' (consider renaming '…\random.py' since it has the same name as the standard library module named 'random' …)
```

최근 버전은 이렇게 파일 이름을 바꾸라고 알려 준다. `test.py`, `json.py`, `types.py`, `email.py`도 자주 겹치는 이름이다.

## 패키지와 상대 import

```text
project/
├─ main.py
└─ shop/
   ├─ __init__.py
   ├─ prices.py
   └─ cart.py
```

`__init__.py`는 패키지를 처음 가져올 때 실행되는 파일이다. 비어 있어도 된다.

패키지 안에서 옆 모듈을 가져올 때는 점으로 시작하는 **상대 import**를 쓸 수 있다. `cart.py`에 `from .prices import PRICES`라고 적으면 같은 패키지의 `prices`를 뜻한다.

이런 파일을 직접 실행하면 오류가 난다.

```text
> python shop/cart.py
ImportError: attempted relative import with no known parent package

> python -m shop.cart
장바구니 합계: 24500
```

파일로 실행하면 Python은 `cart.py`가 `shop` 패키지에 속한다는 것을 모른다. 패키지 안의 모듈은 **프로젝트 폴더에서 `python -m 패키지.모듈`**로 실행한다.

## 순환 import

두 모듈이 서로를 가져오면 한쪽은 아직 실행이 끝나지 않은 상태로 쓰인다.

```python
# user.py
from order import Order

class User: ...
```

```python
# order.py
from user import User

class Order: ...
```

```python
import user                # ImportError: order가 찾는 User가 아직 없다
```

`user`를 실행하다가 첫 줄에서 `order`로 넘어가고, `order`는 다시 `user`에서 `User`를 찾는다. 하지만 `user`는 첫 줄에 멈추어 있어 `class User`까지 가지 못했다.

해결하는 방법은 다음과 같다.

- 둘이 함께 쓰는 것을 **세 번째 모듈**로 옮긴다. 서로 필요하다는 것은 대개 나누는 자리가 잘못되었다는 뜻이다.
- 한쪽의 `import`를 그것을 쓰는 함수 안으로 옮긴다. 함수를 부를 때는 두 모듈이 모두 준비되어 있다.

## 가상환경

외부 패키지를 컴퓨터 전체에 설치하면, 프로젝트마다 필요한 버전이 다를 때 부딪힌다. 가상환경은 프로젝트 폴더 안에 별도의 설치 장소를 만든다.

```powershell
python -m venv .venv                  # 만들기
.venv\Scripts\Activate.ps1            # 켜기 (macOS, Linux는 source .venv/bin/activate)
python -m pip install requests        # 이 가상환경에만 설치된다
python -m pip freeze > requirements.txt
```

가상환경을 켠다는 것은 터미널에서 `python`이라고 쳤을 때 `.venv` 안의 Python이 실행되게 하는 것이다. 켜지 않고 `.venv\Scripts\python.exe main.py`로 직접 실행해도 결과는 같다.

`pip install`보다 **`python -m pip install`**이 안전하다. 지금 쓰는 `python`에 설치한다는 것이 분명하기 때문이다. 설치했는데도 `ModuleNotFoundError`가 난다면 설치한 Python과 실행한 Python이 다른 경우가 많다. 다음 명령으로 확인한다.

```powershell
python -c "import sys; print(sys.executable)"
```

`.venv` 폴더는 크고 컴퓨터마다 다르므로 Git에 올리지 않는다. 대신 필요한 패키지를 적은 `requirements.txt`나 `pyproject.toml`을 올리고, 다른 컴퓨터에서는 가상환경을 새로 만들어 설치한다.

<details>
<summary>확인 문제 · main.py를 실행하면 무엇이 출력될까?</summary>

```text
# data.py                      # tool.py                      # main.py
print("D", end=" ")            print("T", end=" ")            import tool
items = []                     import data                    from data import items
                               data.items.append(1)           import data
                                                              items.append(2)
                                                              print(data.items)
```

`T D [1, 2]`다. `tool`을 실행하면서 `data`를 처음 가져오므로 `T` 다음에 `D`가 나온다. `main`이 `data`를 다시 가져올 때는 실행하지 않는다. `from data import items`로 가져온 `items`는 `data.items`와 같은 리스트를 가리킨다. 이름에 새로 대입한 것이 아니라 **내용을 바꾼 것**이므로 양쪽에서 모두 보인다.

</details>

[예제 코드 내려받기](./code/modules.zip) · 압축을 푼 폴더에서 `python main.py`와 `python -m shop.cart`를 실행한다. 본문의 결과는 Python 3.14에서 실행해 확인했다.
