---
title: "Python asyncio: 기다리는 동안 다른 일 하기"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 02"
summary: "코루틴과 이벤트 루프를 정의하고, await가 실행을 넘기는 시점, 여러 작업을 함께 기다리는 방법과 흔한 실수를 설명한다."
updatedAt: 2026-12-23
tags: ["Python", "asyncio", "코루틴", "비동기"]
---

**코루틴**(coroutine)은 실행 도중에 멈추었다가 이어질 수 있는 함수의 실행이다. **이벤트 루프**(event loop)는 여러 코루틴을 번갈아 실행하며, 하나가 기다리는 동안 다른 것을 실행한다. `asyncio`는 이 방식으로 **스레드 하나에서** 여러 작업을 함께 진행하는 표준 라이브러리다.

이 글은 `await`에서 무슨 일이 일어나는지 설명하고, 여러 작업을 함께 기다리는 방법과 이벤트 루프를 멈추게 하는 실수를 다룬다.

## async와 await

`async def`로 정의한 함수를 불러도 본문은 실행되지 않는다. 코루틴 객체가 만들어질 뿐이다. 실행하려면 `await`로 기다리거나 `asyncio.run()`에 넘긴다.

```python
import asyncio

async def fetch(name, seconds):
    await asyncio.sleep(seconds)       # 네트워크를 기다린다고 하자
    return name

job = fetch("A", 0.1)
type(job).__name__                     # 'coroutine'
asyncio.run(job)                       # 'A'
```

- **`asyncio.run(코루틴)`**: 이벤트 루프를 만들어 코루틴을 끝까지 실행한다. 보통 프로그램에서 한 번만 쓴다.
- **`await 대상`**: 대상이 끝날 때까지 이 코루틴을 멈추고, 그동안 이벤트 루프가 다른 작업을 실행하게 한다. `async def` 안에서만 쓸 수 있다.

`await`를 빠뜨리고 `fetch("A", 1)`이라고만 쓰면 아무 일도 일어나지 않는다. Python은 `RuntimeWarning: coroutine 'fetch' was never awaited`라고 알려 준다.

## 차례로 기다리기와 함께 기다리기

`await`를 이어서 쓰면 **차례로** 실행된다. 앞의 것이 끝나야 다음 것을 시작하기 때문이다. 함께 진행하려면 먼저 모두 시작해 두어야 한다. **`asyncio.gather()`**는 여러 코루틴을 한꺼번에 시작하고, 모두 끝나면 결과를 **넘긴 순서대로** 돌려준다.

```python
import time

async def one_by_one():
    return [await fetch("A", 0.1), await fetch("B", 0.2), await fetch("C", 0.1)]

async def together():
    return await asyncio.gather(fetch("A", 0.1), fetch("B", 0.2), fetch("C", 0.1))

def measure(coroutine):
    start = time.perf_counter()
    result = asyncio.run(coroutine)
    return result, round(time.perf_counter() - start, 1)

measure(one_by_one())                  # (['A', 'B', 'C'], 0.4)
measure(together())                    # (['A', 'B', 'C'], 0.2)
```

![세 작업이 실행되는 시간을 방법별로 비교한다.](./figures/timeline.html)

함께 기다리면 전체 시간은 합이 아니라 **가장 오래 걸리는 작업**의 시간이 된다.

### 태스크

**태스크**(task)는 이벤트 루프에 실행을 예약한 코루틴이다. `asyncio.create_task()`로 만들면 기다리지 않고 다음 줄로 넘어가며, 태스크는 다음 `await`에서 이벤트 루프가 차례를 줄 때 시작된다.

만든 태스크는 변수에 담아 두고 나중에 `await`한다. 이벤트 루프는 태스크를 약하게만 참조하므로, 아무도 가리키지 않는 태스크는 끝나기 전에 사라질 수 있다. 실패했을 때도 `await`하지 않으면 예외를 제때 알기 어렵다.

## TaskGroup

**`asyncio.TaskGroup`**은 태스크를 한 묶음으로 관리한다. `async with`를 벗어날 때 모두 끝나기를 기다리고, 하나가 실패하면 **나머지를 취소**한다.

```python
async def fail():
    await asyncio.sleep(0.05)
    raise ValueError("실패")

async def group():
    try:
        async with asyncio.TaskGroup() as tg:
            tg.create_task(fail())
            tg.create_task(fetch("A", 10))
    except* ValueError as eg:
        print([str(e) for e in eg.exceptions], end=" ")

asyncio.run(group())                   # 출력: ['실패']
```

10초짜리 작업이 있지만 0.05초 만에 끝난다. 여러 작업이 함께 실패할 수 있으므로 예외는 `ExceptionGroup`으로 묶여 나오고, `except*`로 종류별로 꺼낸다. `except*` 블록 안에서는 `return`, `break`, `continue`를 쓸 수 없으므로, 필요한 값은 변수에 담아 두고 블록 밖에서 돌려준다.

| 하나가 실패하면 | `gather()` | `TaskGroup` |
|---|---|---|
| 나머지 작업 | 계속 실행된다 | 취소된다 |
| 받는 예외 | 처음 난 예외 하나 | `ExceptionGroup` |
| 어울리는 경우 | 실패한 것만 따로 처리할 때 | 모두 성공해야 의미가 있을 때 |

실패해도 나머지 결과가 필요하면 `gather(…, return_exceptions=True)`를 쓴다. 예외를 일으키지 않고 결과 목록에 섞어 돌려준다.

## 이벤트 루프를 멈추는 코드

이벤트 루프는 스레드 하나에서 돌아간다. 다른 작업으로 넘어가는 것은 **`await`에서뿐**이므로, 그 사이에 오래 걸리는 코드가 있으면 모든 작업이 함께 멈춘다.

```python
async def blocking(name):
    time.sleep(0.1)                    # await가 없다. 전체가 멈춘다
    return name

async def wrong():
    return await asyncio.gather(blocking("A"), blocking("B"), blocking("C"))

async def right():
    jobs = [asyncio.to_thread(time.sleep, 0.1) for _ in range(3)]
    return await asyncio.gather(*jobs)

measure(wrong())                       # (['A', 'B', 'C'], 0.3)
measure(right())                       # ([None, None, None], 0.1)
```

`async def`로 적었다고 해서 안의 코드가 비동기가 되는 것은 아니다. `time.sleep()`, `requests.get()`, `sqlite3`처럼 비동기를 지원하지 않는 함수는 다음처럼 바꾼다.

| 멈추게 하는 것 | 바꾸는 방법 |
|---|---|
| `time.sleep()` | `await asyncio.sleep()` |
| 비동기를 지원하지 않는 I/O 함수 | `await asyncio.to_thread(함수, 인자)` |
| 오래 걸리는 계산 | 별도의 [프로세스](/archive/python/07-concurrency/threads-and-gil) |

`asyncio.run(main(), debug=True)`로 실행하면 0.1초 넘게 루프를 붙잡은 코드를 찾아 알려 준다.

## 시간 제한과 취소

`asyncio.timeout()`은 블록이 정해진 시간 안에 끝나지 않으면 안의 작업을 취소하고 `TimeoutError`를 낸다. 네트워크처럼 응답이 없을 수 있는 작업에는 항상 시간을 제한한다.

```python
async def limited():
    try:
        async with asyncio.timeout(0.1):
            return await fetch("A", 10)
    except TimeoutError:
        return "시간 초과"

asyncio.run(limited())                 # '시간 초과'
```

취소된 작업에서는 기다리던 `await` 자리에 `CancelledError`가 발생한다. 정리는 `finally`에 적는다. 직접 잡았다면 정리한 뒤 `raise`로 다시 일으켜야 한다. 그대로 삼키면 취소를 요청한 쪽은 작업이 정상적으로 끝난 것으로 본다. `CancelledError`는 `Exception`의 자식이 아니므로 `except Exception`에는 잡히지 않는다.

## 동시에 실행하는 수 제한하기

주소 1,000개를 `gather()`에 모두 넘기면 요청 1,000개가 한꺼번에 나간다. **`asyncio.Semaphore(n)`**은 동시에 들어갈 수 있는 수를 n개로 제한한다.

```python
async def crawl(names):
    gate = asyncio.Semaphore(2)
    async def limited_fetch(name):
        async with gate:
            return await fetch(name, 0.1)
    return await asyncio.gather(*(limited_fetch(n) for n in names))

measure(crawl("ABCD"))                 # (['A', 'B', 'C', 'D'], 0.2)
```

## 무엇을 쓸까

| 상황 | 방법 |
|---|---|
| 기다리는 작업이 많고, 비동기를 지원하는 라이브러리가 있다 | `asyncio` |
| 기다리는 작업인데, 라이브러리가 비동기를 지원하지 않는다 | 스레드 |
| Python 코드로 오래 계산한다 | 프로세스 |
| 작업이 몇 개뿐이고 느리지 않다 | 차례로 실행 |

`asyncio`에서는 `await`가 없는 구간에 다른 작업이 끼어들지 않는다. 스레드보다 경쟁 조건을 따지기 쉽다. 하지만 값을 읽고 저장하는 사이에 `await`가 있으면 같은 문제가 생기므로 `asyncio.Lock`이 필요하다.

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```python
async def job(name, n):
    for i in range(n):
        print(f"{name}{i}", end=" ")
        await asyncio.sleep(0)

async def main():
    task = asyncio.create_task(job("A", 2))
    print("시작", end=" ")
    await job("B", 2)
    await task
    print("끝")

asyncio.run(main())
```

`시작 B0 A0 B1 A1 끝`이다. `create_task()`는 예약만 하므로 `시작`이 먼저 나온다. `await job("B", 2)`는 새 태스크를 만들지 않고 `main` 안에서 바로 실행되어 `B0`을 출력한다. `asyncio.sleep(0)`은 기다리는 시간 없이 차례만 넘기므로 두 작업이 번갈아 실행된다.

</details>

[예제 코드 내려받기](./code/asyncio_demo.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
