---
title: "Python 스레드와 GIL: 언제 빨라지는가"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 01"
summary: "GIL이 막는 것과 막지 않는 것을 측정 결과로 확인하고, 작업의 종류에 맞는 실행 방법과 데이터를 함께 쓸 때의 주의할 점을 설명한다."
updatedAt: 2026-12-23
tags: ["Python", "스레드", "GIL", "프로세스"]
---

**프로세스**(process)는 실행 중인 프로그램이고, 프로세스마다 메모리가 따로 있다. **스레드**(thread)는 프로세스 안에서 코드를 실행하는 흐름이며, 같은 프로세스의 스레드는 메모리를 함께 쓴다.

**GIL**(global interpreter lock)은 한 프로세스에서 **한 번에 하나의 스레드만** Python 코드를 실행하게 하는 잠금이다. 이 글은 GIL이 있어도 스레드가 쓸모 있는 경우를 구분하고, 스레드끼리 데이터를 함께 쓸 때 생기는 문제를 설명한다.

## 기다리는 작업과 계산하는 작업

스레드를 늘려서 빨라지는지는 작업이 시간을 **어디에 쓰는지**에 달려 있다.

- **기다리는 작업**(I/O-bound): 네트워크 응답, 파일, 데이터베이스를 기다린다. 기다리는 동안에는 GIL을 놓으므로 다른 스레드가 실행될 수 있다.
- **계산하는 작업**(CPU-bound): Python 코드로 계속 계산한다. GIL을 번갈아 잡을 뿐이라 스레드를 늘려도 빨라지지 않는다.

같은 일을 세 방법으로 실행해 시간을 재 보았다.

| 방법 | 0.2초 기다리기 5번 | 제곱의 합 계산 4번 |
|---|---:|---:|
| 차례로 | 1.00초 | 3.29초 |
| 스레드 | 0.21초 | 3.50초 |
| 프로세스 | | 0.88초 |

계산하는 작업에서 스레드는 오히려 조금 느려졌다. 프로세스는 저마다 GIL을 따로 가지므로 여러 CPU 코어에서 동시에 계산한다. 정확한 숫자는 컴퓨터마다 다르다.

Python 3.14에는 GIL을 끈 빌드(free-threaded)도 따로 있다. 기본으로 설치되는 것은 GIL이 있는 쪽이며, `sys._is_gil_enabled()`로 확인할 수 있다. NumPy처럼 내부가 C로 된 라이브러리는 계산하는 동안 GIL을 놓기도 하므로 스레드로 빨라질 수 있다.

## ThreadPoolExecutor

스레드를 직접 만들기보다 `concurrent.futures`의 **실행기**(executor)에 맡기는 것이 간단하다. 정해진 수의 스레드가 작업을 나누어 처리한다.

```python
import time
from concurrent.futures import ThreadPoolExecutor

def fetch(n):
    time.sleep(0.1)            # 네트워크를 기다린다고 하자
    return n * 10

start = time.perf_counter()
with ThreadPoolExecutor(max_workers=5) as pool:
    results = list(pool.map(fetch, [3, 1, 2]))

results                        # [30, 10, 20]
round(time.perf_counter() - start, 1)     # 0.1
```

`map()`의 결과는 끝난 순서가 아니라 **넘긴 순서**대로 나온다. `with`를 벗어날 때는 맡긴 작업이 모두 끝나기를 기다린다.

계산하는 작업이라면 이름만 `ProcessPoolExecutor`로 바꾸면 된다. 대신 두 가지 조건이 생긴다.

- 작업을 시작하는 코드를 `if __name__ == "__main__":` 안에 둔다. 새 프로세스가 이 파일을 [모듈로 가져와서](/archive/python/06-programs/modules-and-venv) 함수를 찾기 때문이다. 빠뜨리면 `RuntimeError`가 난다.
- 인자와 결과는 프로세스 사이에서 복사된다. 큰 데이터를 주고받으면 복사하는 시간이 더 걸릴 수 있고, `lambda`처럼 복사할 수 없는 것은 넘기지 못한다.

### 작업에서 난 예외

`submit()`은 작업을 맡기고 **`Future`**를 돌려준다. 작업 중에 난 예외는 `Future` 안에 저장되며, **`result()`를 부를 때** 다시 발생한다. 부르지 않으면 실패한 사실을 알 수 없다.

```python
with ThreadPoolExecutor() as pool:
    future = pool.submit(int, "삼")      # 여기서는 아무 일도 없다

future.result()                          # ValueError: 이제야 드러난다
```

결과가 필요 없는 작업이라도 `result()`를 불러 실패를 확인한다.

## 경쟁 조건

**경쟁 조건**(race condition)은 여러 스레드가 같은 데이터를 다룰 때 실행 순서에 따라 결과가 달라지는 것이다. 다음 함수는 값을 읽고, 잠시 뒤에 1을 더해 저장한다.

```python
from threading import Lock, Thread

count = 0

def add():
    global count
    current = count
    time.sleep(0.05)
    count = current + 1

def run(target):
    threads = [Thread(target=target) for _ in range(10)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

run(add)
count                          # 1
```

열 번 더했는데 1이다. 열 스레드가 모두 0을 읽은 뒤에 저마다 1을 저장했기 때문이다.

GIL은 이런 문제를 막아 주지 않는다. GIL이 보장하는 것은 한순간에 한 스레드만 실행된다는 것이고, **읽기와 저장 사이에 다른 스레드로 바뀌는 것**은 막지 않는다. `sleep`이 없는 `count += 1`도 읽기와 저장으로 나뉘므로 안전하다고 볼 수 없다. 드물게 일어나서 찾기만 더 어렵다.

### 잠금

**잠금**(lock)은 한 번에 한 스레드만 들어갈 수 있는 구역을 만든다. 읽기부터 저장까지를 통째로 넣어야 한다.

```python
lock = Lock()
count = 0

def add_safely():
    global count
    with lock:
        current = count
        time.sleep(0.005)
        count = current + 1

run(add_safely)
count                          # 10
```

잠금 안에 있는 동안 다른 스레드는 기다린다. 그래서 잠금 안에는 꼭 필요한 줄만 둔다. 잠금을 둘 이상 쓸 때는 모든 스레드가 **같은 순서**로 잡아야 한다. 순서가 다르면 서로 상대의 잠금을 기다리며 멈추는 **교착 상태**(deadlock)가 될 수 있다.

### 함께 쓰지 않기

가장 쉬운 해결은 데이터를 함께 쓰지 않는 것이다. 스레드마다 자기 결과를 `return`하게 하고 주 스레드에서 합치면 잠금이 필요 없다. 스레드 사이에 계속 데이터를 넘겨야 한다면, 안에서 잠금을 처리해 주는 `queue.Queue`를 쓴다.

<details>
<summary>확인 문제 · elapsed는 대략 얼마이고, 마지막 식은 무엇을 돌려줄까?</summary>

```python
def job(n):
    time.sleep(0.1)
    return 10 // n

start = time.perf_counter()
with ThreadPoolExecutor(max_workers=2) as pool:
    futures = [pool.submit(job, n) for n in [1, 0, 5, 2]]
elapsed = time.perf_counter() - start

[f.exception() is None for f in futures]
```

약 0.2초이고, 결과는 `[True, False, True, True]`다. 스레드가 둘이므로 작업 넷을 두 번에 나누어 처리한다. 0으로 나눈 작업은 실패했지만 다른 작업에는 영향을 주지 않으며, `with`를 지날 때까지도 예외가 드러나지 않는다. `exception()`은 저장된 예외를 일으키지 않고 돌려준다.

</details>

[예제 코드 내려받기](./code/threads_gil.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다. 표의 시간은 CPU 스레드가 16개인 Windows 컴퓨터에서 쟀다.
