"""예외 처리: 네 블록의 실행 조건, 상속 관계, 예외 바꾸기"""
import json
import warnings


def show(title):
    print(f"\n[{title}]")


def parse(text):
    try:
        n = int(text)
    except ValueError:
        print("숫자 아님", end=" ")
    else:
        print(f"값 {n}", end=" ")
    finally:
        print("끝")


show("네 블록")
parse("3")
parse("삼")
try:
    parse(None)
except TypeError as e:
    print("바깥에서 잡음:", e)

show("상속 관계")
for child, parent in [(KeyError, LookupError), (FileNotFoundError, OSError), (TimeoutError, OSError),
                      (UnicodeDecodeError, ValueError), (ZeroDivisionError, ArithmeticError),
                      (json.JSONDecodeError, ValueError), (KeyboardInterrupt, Exception)]:
    print(f"{child.__name__} → {parent.__name__}: {issubclass(child, parent)}")

show("except가 끝나면 이름이 지워진다")
try:
    1 / 0
except ZeroDivisionError as e:
    saved = e
print("e" in globals(), saved)


class ConfigError(Exception):
    """설정을 읽지 못했다."""


def load(text):
    try:
        return json.loads(text)
    except ValueError as e:
        raise ConfigError("설정 형식이 잘못되었다") from e


show("원래 예외를 연결하기")
try:
    load("{")
except ConfigError as e:
    print(f"{e} ← {type(e.__cause__).__name__}: {e.__cause__}")

show("finally 안의 return")
source = "def f():\n    try:\n        1 / 0\n    finally:\n        return '예외가 사라졌다'\n"
with warnings.catch_warnings(record=True) as caught:
    warnings.simplefilter("always")
    exec(compile(source, "finally_return", "exec"))
print(f(), "/", [f"{w.category.__name__}: {w.message}" for w in caught])


def divide(x):
    try:
        return 10 / x
    except TypeError:
        return "타입"
    finally:
        print("F", end=" ")


show("확인 문제")
for v in [2, "a", 0]:
    try:
        print(divide(v), end=" ")
    except ArithmeticError:
        print("산술", end=" ")
    else:
        print("정상", end=" ")
print()
