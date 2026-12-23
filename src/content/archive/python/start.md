---
title: "Python 학습 가이드"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 00"
summary: "Python 아카이브의 일곱 단원이 다루는 내용과 읽는 순서, 증상으로 글을 찾는 방법을 안내한다."
updatedAt: 2026-12-23
tags: ["Python"]
---

이 아카이브는 Python에서 **자주 헷갈리는 개념과 다시 찾아볼 만한 개념**을 골라 정리한 복기용 노트다. 문법 전체를 나열하지 않고, 글마다 개념 하나를 정의한 뒤 동작과 주의할 점을 설명한다.

이 글은 단원의 구성과 읽는 순서를 안내한다.

## 단원

| 단원 | 다루는 내용 |
|---|---|
| [1. 값과 이름](/archive/python/01-names/names-and-objects) | 이름과 객체, 나눗셈과 실수 오차, 문자와 바이트, 참·거짓 판정, 반복문 |
| [2. 컬렉션](/archive/python/02-collections/lists-and-copies) | 얕은 복사와 깊은 복사, 해시와 키의 조건, 컴프리헨션, 정렬 기준 |
| [3. 함수](/archive/python/03-functions/arguments) | 인자와 기본값, 스코프와 클로저, 데코레이터, 제너레이터 |
| [4. 클래스](/archive/python/04-classes/attributes-and-inheritance) | 속성을 찾는 순서, 상속, 특수 메서드와 property, dataclass |
| [5. 예외와 파일](/archive/python/05-errors-files/exceptions) | 예외 처리, with 문, 경로와 인코딩, JSON과 CSV |
| [6. 프로그램 구성](/archive/python/06-programs/modules-and-venv) | import와 패키지, 가상환경, 타입 힌트, pytest |
| [7. 동시성](/archive/python/07-concurrency/threads-and-gil) | 스레드와 GIL, 프로세스, asyncio |

1단원의 [이름과 객체](/archive/python/01-names/names-and-objects)는 모든 단원에서 쓰는 규칙이므로 먼저 읽는다. 복사, 기본값, 클로저, 클래스 속성에서 생기는 문제가 대부분 이 규칙으로 설명된다.

## 증상으로 찾기

코드가 예상과 다르게 움직일 때는 증상에서 시작하는 편이 빠르다.

| 증상 | 읽을 글 |
|---|---|
| 한쪽을 바꿨는데 다른 쪽도 바뀐다 | [이름과 객체](/archive/python/01-names/names-and-objects), [얕은 복사](/archive/python/02-collections/lists-and-copies) |
| 함수가 이전에 부른 값을 기억한다 | [가변 기본값](/archive/python/03-functions/arguments) |
| 모든 객체가 같은 리스트를 쓴다 | [가변 클래스 속성](/archive/python/04-classes/attributes-and-inheritance) |
| 반복문에서 만든 함수가 모두 마지막 값으로 동작한다 | [늦은 바인딩](/archive/python/03-functions/closures) |
| 변수에 `None`이 들어 있다 | [바꾸는 연산](/archive/python/02-collections/lists-and-copies), [돌려주는 값](/archive/python/03-functions/arguments) |
| 두 번째로 돌 때 아무것도 나오지 않는다 | [제너레이터](/archive/python/03-functions/generators) |
| 0을 넘겼는데 기본값이 쓰인다 | [and와 or의 결과](/archive/python/01-names/truth-and-loops) |
| `0.1 + 0.2 == 0.3`이 거짓이다 | [실수의 오차](/archive/python/01-names/numbers-and-strings) |
| 집합이나 딕셔너리에 넣을 수 없다 | [키의 조건](/archive/python/02-collections/dicts-and-sets), [`__eq__`와 `__hash__`](/archive/python/04-classes/special-methods) |
| `UnboundLocalError`가 난다 | [대입하면 지역 이름이 된다](/archive/python/03-functions/closures) |
| `UnicodeDecodeError`가 난다 | [인코딩 지정하기](/archive/python/05-errors-files/files-and-json) |
| 설치했는데 `ModuleNotFoundError`가 난다 | [가상환경](/archive/python/06-programs/modules-and-venv) |
| 스레드를 늘려도 빨라지지 않는다 | [GIL](/archive/python/07-concurrency/threads-and-gil) |
| 비동기 코드인데 차례로 실행된다 | [asyncio](/archive/python/07-concurrency/asyncio) |

## 먼저 읽을 글

필요한 주제만 찾아 읽을 때는 바탕이 되는 글이 있다.

| 읽으려는 글 | 먼저 읽을 글 |
|---|---|
| 데코레이터 | 함수의 인자, 스코프와 클로저 |
| dataclass | 클래스, 특수 메서드 |
| with 문 | 예외 처리, 제너레이터 |
| 타입 힌트와 pytest | 모듈과 가상환경 |
| asyncio | 스레드와 GIL, 제너레이터 |

## 예제 실행하기

글 끝의 링크에서 예제 코드를 받을 수 있다. Python 3.14를 기준으로 작성했으며, 대부분 파일 하나로 바로 실행된다.

```powershell
python names.py
```

6단원의 예제는 파일이 여러 개라 압축 파일로 묶었다. 테스트와 타입 검사를 직접 돌려 보려면 가상환경을 만들어 도구를 설치한다.

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install pytest mypy
.venv\Scripts\python.exe -m pytest
```

글마다 확인 문제가 하나씩 있다. 답을 펼치기 전에 결과와 그 이유를 먼저 적어 보면 이해한 부분과 놓친 부분을 구분하기 쉽다.
