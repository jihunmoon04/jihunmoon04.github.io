"""asyncio: 함께 기다리기, TaskGroup, 이벤트 루프를 멈추는 코드, 시간 제한"""
import asyncio
import time


def show(title):
    print(f"\n[{title}]")


def measure(label, coroutine):
    start = time.perf_counter()
    result = asyncio.run(coroutine)
    print(f"{label}: {result} {time.perf_counter() - start:.2f}초")


async def fetch(name, seconds):
    await asyncio.sleep(seconds)
    return name


async def one_by_one():
    return [await fetch("A", 0.1), await fetch("B", 0.2), await fetch("C", 0.1)]


async def together():
    return await asyncio.gather(fetch("A", 0.1), fetch("B", 0.2), fetch("C", 0.1))


async def fail():
    await asyncio.sleep(0.05)
    raise ValueError("실패")


async def group():
    try:
        async with asyncio.TaskGroup() as tg:
            tg.create_task(fail())
            slow = tg.create_task(fetch("A", 10))
    except* ValueError as eg:
        messages = [str(e) for e in eg.exceptions]  # except* 안에서는 return을 쓸 수 없다
    return messages, f"나머지 취소: {slow.cancelled()}"


async def gather_failure():
    slow = asyncio.create_task(fetch("A", 0.1))
    try:
        await asyncio.gather(fail(), slow)
    except ValueError as e:
        return str(e), f"나머지는 끝까지 실행: {await slow}"


async def keep_exceptions():
    return await asyncio.gather(fail(), fetch("A", 0.1), return_exceptions=True)


async def blocking(name):
    time.sleep(0.1)
    return name


async def wrong():
    return await asyncio.gather(*(blocking(n) for n in "ABC"))


async def right():
    return await asyncio.gather(*(asyncio.to_thread(time.sleep, 0.1) for _ in range(3)))


async def limited():
    try:
        async with asyncio.timeout(0.1):
            return await fetch("A", 10)
    except TimeoutError:
        return "시간 초과"


async def crawl(names):
    gate = asyncio.Semaphore(2)

    async def limited_fetch(name):
        async with gate:
            return await fetch(name, 0.1)

    return await asyncio.gather(*(limited_fetch(n) for n in names))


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


if __name__ == "__main__":
    show("차례로와 함께")
    measure("차례로", one_by_one())
    measure("gather", together())

    show("하나가 실패하면")
    measure("TaskGroup", group())
    measure("gather", gather_failure())
    measure("return_exceptions", keep_exceptions())

    show("이벤트 루프를 멈추는 코드")
    measure("time.sleep", wrong())
    measure("to_thread", right())

    show("시간 제한과 개수 제한")
    measure("timeout", limited())
    measure("Semaphore(2)", crawl("ABCD"))
    print("CancelledError는 Exception의 자식인가:", issubclass(asyncio.CancelledError, Exception))

    show("확인 문제")
    asyncio.run(main())
