---
title: "Python 파일과 JSON: 경로, 인코딩, 저장"
course: "Python 프로그래밍"
courseSlug: "python"
week: "NOTE 03"
summary: "pathlib로 경로를 다루고 인코딩을 지정해 파일을 읽고 쓰는 방법, JSON과 CSV로 저장할 때 바뀌는 타입을 정리한다."
updatedAt: 2026-12-23
tags: ["Python", "파일", "pathlib", "JSON", "CSV"]
---

파일에는 바이트만 저장된다. **텍스트 모드**로 열면 Python이 인코딩에 따라 바이트와 문자를 바꾸어 주고, **바이너리 모드**로 열면 바이트를 그대로 다룬다. **JSON**은 딕셔너리와 리스트 모양의 데이터를 글자로 적는 형식이다.

이 글은 파일을 다룰 때 자주 어긋나는 세 가지인 **경로의 기준, 인코딩, 저장했다가 읽으면 달라지는 타입**을 설명한다.

## 경로: pathlib

`pathlib.Path`는 경로를 나타내는 객체다. `/`로 이어 붙이면 운영체제에 맞는 경로가 된다.

```python
from pathlib import Path

p = Path("data") / "2026" / "report.tar.gz"
p.name                     # 'report.tar.gz'
p.suffix                   # '.gz'
p.stem                     # 'report.tar'
p.parent.name              # '2026'
p.exists()                 # False
```

### 상대 경로의 기준

`Path("data.json")` 같은 상대 경로는 코드 파일의 위치가 아니라 **현재 작업 폴더**, 즉 프로그램을 실행한 폴더에서 찾는다. 같은 코드도 어디에서 실행하느냐에 따라 `FileNotFoundError`가 날 수 있다.

코드와 함께 두는 파일은 코드 파일을 기준으로 적는다.

```python
BASE = Path(__file__).resolve().parent
config = BASE / "config.json"
```

## 파일 열기

| 모드 | 하는 일 | 파일이 이미 있으면 |
|---|---|---|
| `"r"` | 읽기 (기본값) | 읽는다. 없으면 `FileNotFoundError` |
| `"w"` | 쓰기 | **내용을 지우고** 새로 쓴다 |
| `"a"` | 이어 쓰기 | 끝에 덧붙인다 |
| `"x"` | 새로 만들기 | `FileExistsError` |

`"rb"`, `"wb"`처럼 `b`를 붙이면 바이너리 모드가 되어 `str` 대신 `bytes`를 주고받는다. 이미지나 압축 파일에 쓴다.

`"w"`는 **여는 순간** 파일을 비운다. 쓰기 전에 예외가 나도 원래 내용은 이미 사라진 뒤다.

### 인코딩 지정하기

텍스트로 열 때는 항상 `encoding="utf-8"`을 적는다. 적지 않으면 Python 3.14까지는 운영체제의 설정을 따르며, 한국어 Windows에서는 보통 `cp949`다. 내 컴퓨터에서 쓴 파일을 다른 컴퓨터에서 읽을 때 `UnicodeDecodeError`가 나는 흔한 원인이다. 3.15부터는 UTF-8이 기본이지만, 적어 두면 버전과 관계없이 같은 결과가 나온다.

엑셀에서 저장한 CSV를 읽었더니 첫 글자 앞에 `\ufeff`가 붙어 있다면 `encoding="utf-8-sig"`로 읽는다. 파일 맨 앞에 붙은 표시(BOM)를 떼어 준다.

### 읽는 방법

```python
memo = Path("memo.txt")
memo.write_text("첫 줄\n둘째 줄\n", encoding="utf-8")
memo.read_text(encoding="utf-8")          # '첫 줄\n둘째 줄\n'

with open(memo, encoding="utf-8") as f:
    lines = [line.rstrip("\n") for line in f]
lines                                     # ['첫 줄', '둘째 줄']
```

작은 파일은 `read_text()`로 한 번에 읽고, 큰 파일은 `for line in f`로 한 줄씩 읽는다. 이때 각 줄의 끝에는 줄바꿈 문자 `\n`이 붙어 있다. `print(line)`에서 빈 줄이 하나씩 더 나오는 까닭이다.

## JSON

| 함수 | 바꾸는 방향 | 대상 |
|---|---|---|
| `json.dumps(obj)` | 객체 → 문자열 | 문자열을 돌려준다 |
| `json.loads(text)` | 문자열 → 객체 | 문자열을 받는다 |
| `json.dump(obj, f)`, `json.load(f)` | 위와 같음 | 열린 파일 |

이름 끝의 `s`는 string이다.

```python
import json

data = {"이름": "수진", "점수": [90, None, True]}
json.dumps(data, ensure_ascii=False)      # '{"이름": "수진", "점수": [90, null, true]}'
json.dumps("가")                          # '"\\uac00"'
```

기본 설정은 한글을 `\uac00` 같은 코드로 적는다. 읽는 데는 문제가 없지만 사람이 볼 파일이라면 `ensure_ascii=False`를, 줄을 나누려면 `indent=2`를 넣는다.

### 저장하면 달라지는 타입

JSON에 없는 타입은 비슷한 것으로 바뀌거나 오류가 난다. 다시 읽어도 원래 타입으로 돌아오지 않는다.

| 저장할 때 | 다시 읽으면 |
|---|---|
| 튜플 `(1, 2)` | 리스트 `[1, 2]` |
| 정수 키 `{1: "a"}` | 문자열 키 `{"1": "a"}` |
| `set`, `datetime`, `Path` | 저장할 때 `TypeError` |

```python
from datetime import date

json.loads(json.dumps({1: (2, 3)}))       # {'1': [2, 3]}
json.dumps({"날짜": date(2026, 12, 23)})  # TypeError: date는 JSON으로 적을 수 없다
json.dumps(date(2026, 12, 23), default=str)   # '"2026-12-23"'
```

`default`에는 바꿀 수 없는 값을 만났을 때 부를 함수를 넘긴다. `str`로 저장한 날짜는 읽을 때 `date.fromisoformat()`으로 직접 되돌려야 한다.

## CSV

`csv` 모듈로 읽은 값은 **모두 문자열**이다. 계산하기 전에 숫자로 바꾼다. 쉼표가 든 값은 따옴표로 감싸져 있으므로 `line.split(",")`로 직접 자르면 어긋난다.

```python
import csv

with open("s.csv", "w", encoding="utf-8", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["이름", "금액"])
    writer.writerow(["수진", "1,200"])

with open("s.csv", encoding="utf-8", newline="") as f:
    rows = list(csv.DictReader(f))
rows                                      # [{'이름': '수진', '금액': '1,200'}]
```

CSV 파일을 열 때는 `newline=""`을 넣는다. 빠뜨리면 Windows에서 줄바꿈이 두 번 들어가 한 줄씩 빈 줄이 생긴다.

## 안전하게 저장하기

파일을 쓰는 도중에 프로그램이 멈추면 반만 쓰인 파일이 남는다. 중요한 파일은 **임시 파일에 모두 쓴 다음 이름을 바꾼다.**

```python
import os

def save(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)

save(Path("state.json"), {"n": 1})
json.loads(Path("state.json").read_text(encoding="utf-8"))   # {'n': 1}
```

`os.replace()`는 같은 드라이브 안에서 기존 파일을 한 번에 바꾼다. 도중에 멈추더라도 이전 파일이나 새 파일 가운데 하나가 온전히 남는다.

<details>
<summary>확인 문제 · 마지막 식의 값은?</summary>

```python
p = Path("t.txt")
with open(p, "w", encoding="utf-8") as f:
    f.write("가나\n")
with open(p, "a", encoding="utf-8") as f:
    f.write(json.dumps({"k": (1, 2)}))

with open(p, encoding="utf-8") as f:
    first = next(f)
    rest = json.loads(f.read())

len(first), rest["k"]
```

`(3, [1, 2])`다. 텍스트로 읽은 첫 줄은 `가나\n`이므로 줄바꿈까지 세 문자다. 파일은 읽은 위치를 기억하므로 `f.read()`는 둘째 줄부터 읽는다. 튜플은 JSON을 거치면서 리스트가 된다.

</details>

[예제 코드 내려받기](./code/files_json.py) · 본문의 결과는 Python 3.14에서 실행해 확인했다.
