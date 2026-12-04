---
title: '9.2 문자 스트림과 버퍼'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.7–14 · UTF-8 텍스트를 쓰고, 문자 단위 읽기의 -1과 줄 단위 읽기의 null을 구별한다.'
updatedAt: '2026-12-04T15:11:00+09:00'
tags: ['Java', 'FileReader', 'FileWriter', '버퍼', 'UTF-8']
---

강의자료 `Chapter 9 · Input/Output with java.io` p.7–14 해설입니다. 파일에 문자 배열을 쓴 뒤 문자 단위와 줄 단위로 각각 읽습니다. 같은 텍스트라도 어떤 메서드로 읽고 출력하느냐에 따라 콘솔의 줄바꿈이 달라집니다.

## 1. FileWriter로 텍스트 쓰기 · p.7–9

문자 출력 스트림은 Java의 문자를 지정한 문자셋에 따라 바이트로 바꿔 저장합니다. 실행 예제에서는 `StandardCharsets.UTF_8`을 고정해 읽기와 쓰기에 같은 기준을 사용합니다. 저장할 문장 중 `\n`은 줄 끝을 나타내는 문자입니다.

`FileWriter(path, charset)`는 기존 파일을 덮어쓸 수 있습니다. 같은 파일의 뒤에 내용을 이어 쓰려면 `FileWriter(path, charset, true)`로 엽니다. 출력 파일의 부모 폴더는 미리 존재해야 합니다.

**[`FileWriterDemo.java`](./lecture-code/FileWriterDemo.java)** — 문자열에서 문자 배열을 만든 다음 `data/writer-output.txt`에 씁니다. `try-with-resources` 블록을 벗어나면 `FileWriter`가 닫힙니다.

<details>
<summary>FileWriterDemo 핵심 코드</summary>

```java
String source = "File Writer \nDemonstration";
char[] chars = new char[source.length()];
source.getChars(0, source.length(), chars, 0);
// 문자 배열을 UTF-8로 기록하고 블록을 벗어날 때 스트림을 닫는다.
try (FileWriter fw = new FileWriter(path, StandardCharsets.UTF_8)) {
    fw.write(chars);
}
```

</details>

**확인.** 기존 내용 `XY`가 있는 파일을 이어 쓰기로 열어 같은 스트림에 `A`, `B`를 차례로 쓰고 닫으면 `XYAB`가 됩니다. 기본 설정으로 열면 결과는 `AB`입니다.

**암기 요소**

- 문자 출력은 문자 → 인코딩 → 파일 바이트 순서입니다.
- append 생성자 인자 `true`는 기존 파일 끝에 기록합니다.

## 2. FileReader와 EOF · p.10

`FileReader`는 파일 바이트를 문자로 디코딩합니다. 한 번에 하나씩 읽는 `read()`는 UTF-16 코드 단위 값 또는 입력 끝을 뜻하는 `-1`을 `int`로 반환합니다. 먼저 `-1`을 검사한 뒤 문자로 변환해야 EOF 값을 문자로 출력하는 일을 피할 수 있습니다.

**[`FileReaderDemo.java`](./lecture-code/FileReaderDemo.java)** — 기본 샘플을 문자 단위로 그대로 출력합니다. `java FileReaderDemo data/writer-output.txt`를 실행하면 앞 절에서 직접 만든 파일을 읽을 수 있습니다.

<details>
<summary>FileReaderDemo 핵심 코드</summary>

```java
try (FileReader fr = new FileReader(path, StandardCharsets.UTF_8)) {
    int ch;
    // 읽기 결과가 -1이면 변환과 출력 없이 반복을 끝낸다.
    while ((ch = fr.read()) != -1) {
        System.out.print((char) ch);
    }
}
```

</details>

샘플의 첫째 줄과 둘째 줄 사이에 있는 줄바꿈도 한 번의 `read()`에서 반환됩니다. `print`가 받은 값을 그대로 내보내므로 원래의 줄바꿈이 보입니다. 경로가 없어서 열 수 없는 경우에는 `IOException` 계열의 예외가 발생합니다. 정상적으로 끝까지 읽었을 때의 EOF와 구별합니다.

**확인.** 두 글자 `AB`가 들어 있는 파일에서 `read()`를 세 번 호출하면 세 번째 결과는 `-1`입니다. 반복문이 세 번 호출해도 출력하는 문자는 두 글자입니다.

**암기 요소**

- `int` 변수에 읽고 EOF 검사 후 `char`로 변환합니다.
- 파일 I/O 예외는 처리하거나 메서드에 전파를 선언합니다.

## 3. BufferedWriter로 출력 모으기 · p.11–13

`BufferedWriter`는 다른 `Writer`를 감싸 작은 쓰기 요청을 모을 수 있습니다. 버퍼의 앞쪽에서 문자를 받은 뒤 필요할 때 아래 `FileWriter`로 전달하고, 아래 스트림이 UTF-8로 인코딩합니다. 따라서 `write()` 호출이 끝난 시점에도 일부 문자가 버퍼에 남아 있을 수 있습니다.

| 메서드 | 버퍼에 남은 출력 | 이후 같은 Writer 사용 |
|---|---|---|
| `write(...)` | 버퍼에 담기거나 필요에 따라 아래 스트림으로 전달 | 가능 |
| `flush()` | 아래 스트림으로 전달 | 가능 |
| `close()` | 남은 출력을 전달한 뒤 연결된 스트림도 닫음 | 종료 |

**[`BufferedWriterDemo.java`](./lecture-code/BufferedWriterDemo.java)** — `BufferedWriter`로 두 줄짜리 텍스트를 써서 `data/buffered-writer-output.txt`에 저장합니다.

<details>
<summary>BufferedWriterDemo 핵심 코드</summary>

```java
try (BufferedWriter bw = new BufferedWriter(new FileWriter(path, StandardCharsets.UTF_8))) {
    bw.write(chars);
}
```

</details>

**확인.** 스트림을 계속 열어 둔 상태에서 지금까지 기록한 출력을 아래로 보내려면 `flush()`를 호출합니다. `close()`를 호출하면 같은 객체에 계속 쓸 수 없습니다.

**암기 요소**

- 출력 방향은 프로그램 → `BufferedWriter` → `FileWriter` → 파일입니다.
- 버퍼를 쓰는 것과 파일을 이어 쓰기로 여는 것은 각각 별도로 설정합니다.

## 4. BufferedReader로 한 줄씩 읽기 · p.14

`readLine()`은 줄 끝 문자를 제외한 문자열을 반환합니다. 내용이 없는 줄은 빈 문자열 `""`입니다. `null`은 읽을 줄이 더 없다는 뜻입니다. 따라서 `while ((line = br.readLine()) != null)`은 빈 줄도 처리합니다.

**[`BufferedReaderDemo.java`](./lecture-code/BufferedReaderDemo.java)** — `data/sample.txt`를 한 줄씩 읽고 강의 예제와 같이 각 줄을 `print`로 이어서 표시합니다. 마지막에는 콘솔 줄바꿈 한 번을 출력합니다.

<details>
<summary>BufferedReaderDemo 핵심 코드</summary>

```java
try (BufferedReader br = new BufferedReader(new FileReader(path, StandardCharsets.UTF_8))) {
    String line;
    // 줄 끝 문자가 제거된 문자열을 다음 줄바꿈 없이 표시한다.
    while ((line = br.readLine()) != null) {
        System.out.print(line);
    }
}
System.out.println();
```

</details>

기본 샘플을 `FileReaderDemo`로 읽으면 `File Reader`와 `Demonstration`이 별도 줄에 표시됩니다. `BufferedReaderDemo`에서는 `File ReaderDemonstration`이 한 줄에 나옵니다. 출력할 때 각 줄에 줄바꿈을 넣으려면 반복문에서 `println(line)`을 사용합니다.

**확인.** 첫 줄이 빈 줄이라면 `readLine()`의 첫 반환값은 `""`입니다. 이후에 읽을 줄이 없을 때 `null`이 나옵니다.

**암기 요소**

- `read()`는 끝에서 `-1`, `readLine()`은 끝에서 `null`을 반환합니다.
- `readLine()`으로 제거된 줄바꿈을 화면에 넣는 것은 출력 코드의 역할입니다.
