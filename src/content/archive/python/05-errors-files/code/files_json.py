"""파일과 JSON: 경로, 인코딩, 타입의 변화, 안전한 저장 (임시 폴더에서 실행)"""
import csv
import json
import locale
import os
import tempfile
from datetime import date
from pathlib import Path


def show(title):
    print(f"\n[{title}]")


def save(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


with tempfile.TemporaryDirectory() as folder:
    base = Path(folder)

    show("경로")
    p = Path("data") / "2026" / "report.tar.gz"
    print(p.name, p.stem, p.suffix, p.parent.name, p.exists())
    print("이 코드 파일의 폴더:", Path(__file__).resolve().parent.name)

    show("인코딩")
    print("이 컴퓨터의 기본 인코딩:", locale.getencoding())
    memo = base / "memo.txt"
    memo.write_text("첫 줄\n둘째 줄\n", encoding="utf-8")
    print("파일에 저장된 바이트:", memo.read_bytes()[-5:])
    with open(memo, encoding="utf-8") as f:
        print([line for line in f])
    bom = base / "bom.csv"
    bom.write_text("이름", encoding="utf-8-sig")
    print(repr(bom.read_text(encoding="utf-8")), repr(bom.read_text(encoding="utf-8-sig")))

    show("JSON을 거치면 달라지는 타입")
    print(json.loads(json.dumps({1: (2, 3), "없음": None})))
    try:
        json.dumps({"날짜": date(2026, 12, 23)})
    except TypeError as e:
        print("TypeError:", e)
    print(json.dumps({"날짜": date(2026, 12, 23)}, default=str, ensure_ascii=False))

    show("CSV")
    sheet = base / "s.csv"
    with open(sheet, "w", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows([["이름", "금액"], ["수진", "1,200"]])
    print(sheet.read_text(encoding="utf-8").splitlines())
    with open(sheet, encoding="utf-8", newline="") as f:
        print(list(csv.DictReader(f)))

    show("안전한 저장")
    save(base / "state.json", {"n": 1})
    print((base / "state.json").read_text(encoding="utf-8"), sorted(x.name for x in base.iterdir()))
