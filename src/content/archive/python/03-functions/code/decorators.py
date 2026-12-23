"""데코레이터: 실행 시점, wraps, 인자를 받는 데코레이터"""
import time
from functools import cache, wraps


def show(title):
    print(f"\n[{title}]")


def trace(func):
    print(f"감싸기: {func.__name__}")

    @wraps(func)
    def wrapper(*args, **kwargs):
        print(f"호출: {func.__name__}{args}")
        return func(*args, **kwargs)

    return wrapper


show("정의할 때와 호출할 때")


@trace
def add(a, b):
    return a + b


print("정의 끝")
print(add(1, 2))
print("이름:", add.__name__, "/ 원래 함수:", add.__wrapped__(3, 4))


def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            return [func(*args, **kwargs) for _ in range(times)]
        return wrapper
    return decorator


show("인자를 받는 데코레이터")


@repeat(3)
def word():
    return "야호"


print(word())


def tag(name):
    def decorator(func):
        @wraps(func)
        def wrapper():
            return f"<{name}>{func()}</{name}>"
        return wrapper
    return decorator


show("겹쳐 쓰기")


@tag("b")
@tag("i")
def title():
    return "제목"


print(title())


def timed(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            print(f"{func.__name__}: {time.perf_counter() - start:.3f}초")
    return wrapper


show("실행 시간 재기")


@timed
def wait():
    time.sleep(0.05)


wait()

show("cache")


@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)


print(fib(80), fib.cache_info())
