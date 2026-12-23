"""with 문과 컨텍스트 매니저: 들어갈 때와 나올 때, contextmanager, sqlite3"""
import os
import sqlite3
import tempfile
from contextlib import closing, contextmanager, suppress
from pathlib import Path


def show(title):
    print(f"\n[{title}]")


show("파일은 닫히지만 이름은 남는다")
with tempfile.TemporaryDirectory() as folder:
    path = Path(folder, "memo.txt")
    path.write_text("첫 줄\n둘째 줄\n", encoding="utf-8")
    with open(path, encoding="utf-8") as f:
        text = f.read()
    print(text.splitlines(), f.closed)
    try:
        f.read()
    except ValueError as e:
        print("ValueError:", e)
print("임시 폴더가 남아 있는가:", os.path.exists(folder))


class Section:
    def __init__(self, name):
        self.name = name

    def __enter__(self):
        print(f"<{self.name}>", end=" ")
        return self.name.upper()

    def __exit__(self, exc_type, exc, tb):
        print(f"</{self.name}: {exc_type.__name__ if exc_type else '예외 없음'}>", end=" ")


show("들어갈 때와 나올 때")
with Section("a") as x, Section("b"):
    print(x, end=" ")
print()
try:
    with Section("c"):
        raise ValueError
except ValueError:
    print("바깥에서 잡음")


@contextmanager
def careless():
    print("준비", end=" ")
    yield
    print("정리", end=" ")


@contextmanager
def careful():
    print("준비", end=" ")
    try:
        yield
    finally:
        print("정리", end=" ")


show("yield를 try 안에 두는 까닭")
for manager in (careless, careful):
    with suppress(ValueError):
        with manager():
            raise ValueError
    print(f"← {manager.__name__}")

show("sqlite3의 with는 연결을 닫지 않는다")
db = sqlite3.connect(":memory:")
with db:
    db.execute("CREATE TABLE t (n)")
    db.execute("INSERT INTO t VALUES (1)")
with suppress(ZeroDivisionError):
    with db:
        db.execute("INSERT INTO t VALUES (2)")
        1 / 0
print("예외가 난 쪽은 되돌려졌다:", db.execute("SELECT n FROM t").fetchall())
db.close()
with closing(sqlite3.connect(":memory:")) as db:
    pass
try:
    db.execute("SELECT 1")
except sqlite3.ProgrammingError as e:
    print("ProgrammingError:", e)


@contextmanager
def step(name):
    print(f"{name}+", end=" ")
    try:
        yield
    except ValueError:
        print(f"{name}!", end=" ")
    finally:
        print(f"{name}-", end=" ")


show("확인 문제")
with step("A"):
    with step("B"):
        raise ValueError
    print("도착", end=" ")
print()
