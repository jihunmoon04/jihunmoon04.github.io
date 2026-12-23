"""스레드와 GIL: 기다리는 작업과 계산하는 작업, 경쟁 조건, 예외 확인"""
import sys
import threading
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from queue import Queue


def show(title):
    print(f"\n[{title}]")


def wait(_):
    time.sleep(0.2)


def compute(n):
    total = 0
    for i in range(n):
        total += i * i
    return total


def measure(label, run):
    start = time.perf_counter()
    run()
    print(f"{label}: {time.perf_counter() - start:.2f}초")


count = 0
lock = threading.Lock()


def add():
    global count
    current = count
    time.sleep(0.05)
    count = current + 1


def add_safely():
    global count
    with lock:
        current = count
        time.sleep(0.005)
        count = current + 1


def run_threads(target, n=10):
    global count
    count = 0
    threads = [threading.Thread(target=target) for _ in range(n)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    return count


def worker(jobs, results):
    while (n := jobs.get()) is not None:
        results.append(n * n)


def main():
    print("Python", sys.version.split()[0], "/ GIL 사용:", sys._is_gil_enabled())

    show("기다리는 작업 5개")
    measure("차례로", lambda: [wait(i) for i in range(5)])
    with ThreadPoolExecutor(max_workers=5) as pool:
        measure("스레드 5개", lambda: list(pool.map(wait, range(5))))

    show("계산하는 작업 4개")
    sizes = [5_000_000] * 4
    measure("차례로", lambda: [compute(n) for n in sizes])
    with ThreadPoolExecutor(max_workers=4) as pool:
        measure("스레드 4개", lambda: list(pool.map(compute, sizes)))
    with ProcessPoolExecutor(max_workers=4) as pool:
        list(pool.map(compute, [1] * 4))  # 프로세스를 미리 띄워 둔다
        measure("프로세스 4개", lambda: list(pool.map(compute, sizes)))

    show("경쟁 조건: 1을 열 번 더하기")
    print("잠금 없이:", run_threads(add), "/ 잠금 사용:", run_threads(add_safely))

    show("맡긴 작업의 예외")
    with ThreadPoolExecutor() as pool:
        future = pool.submit(int, "삼")
    print("with를 지났지만 아무 말이 없다")
    try:
        future.result()
    except ValueError as e:
        print("result()에서 드러난다:", e)

    show("큐로 일 나누기")
    jobs, results = Queue(), []
    threads = [threading.Thread(target=worker, args=(jobs, results)) for _ in range(3)]
    for t in threads:
        t.start()
    for n in range(5):
        jobs.put(n)
    for _ in threads:
        jobs.put(None)  # 스레드마다 끝을 알린다
    for t in threads:
        t.join()
    print(sorted(results))


if __name__ == "__main__":
    main()
