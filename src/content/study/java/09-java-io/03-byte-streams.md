---
title: '9.3 바이트 스트림과 버퍼'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.15–23 · 0~255와 EOF를 구별하고, 바이트 버퍼가 입출력 호출에 미치는 영향을 살펴본다.'
updatedAt: '2026-12-04T15:12:00+09:00'
tags: ['Java', 'InputStream', 'OutputStream', '바이트', '버퍼']
---

강의자료 `Chapter 9 · Input/Output with java.io` p.15–23 해설입니다. 숫자 0부터 4까지를 파일에 바이트로 쓰고 다시 숫자로 읽습니다. 뒤에서는 같은 작업에 버퍼를 붙여 파일의 데이터와 프로그램에서 읽는 값이 어떻게 유지되는지 확인합니다.

## 1. 한 바이트씩 쓰기 · p.15–19

`FileOutputStream`은 바이트를 그대로 파일에 보냅니다. 인자 타입이 `int`인 `write(int)`도 하위 8비트만 기록합니다. 예를 들어 `write(65)`는 `0x41` 한 바이트를 기록하고, `write(256)`은 하위 8비트가 모두 0이어서 `0x00`을 기록합니다. 값 65 전체를 4바이트로 저장하려면 다음 기사에서 보는 `writeInt(65)`를 사용합니다.

**[`FileOutputStreamDemo.java`](./lecture-code/FileOutputStreamDemo.java)** — `data/bytes-output.bin`에 `00 01 02 03 04`를 저장합니다. 숫자 0부터 4까지의 값을 보냈으므로 텍스트 편집기에서 보이는 문자 `01234`와는 저장된 바이트가 다릅니다.

<details>
<summary>FileOutputStreamDemo 핵심 코드</summary>

```java
try (FileOutputStream fos = new FileOutputStream(path)) {
    // write(int)는 반복마다 하위 8비트 한 바이트를 기록한다.
    for (int i = 0; i < 5; i++) fos.write(i);
}
```

</details>

| 표현 | 저장되는 바이트 | 크기 |
|---|---|---:|
| `write(4)` | `04` | 1바이트 |
| UTF-8로 문자 `'4'` 쓰기 | `34` | 1바이트 |
| `writeInt(4)` | `00 00 00 04` | 4바이트 |

**확인.** `write(255)`와 `write(-1)`은 모두 하위 8비트가 `FF`입니다. 둘을 한 번씩 쓰면 파일에는 `FF FF`가 남습니다.

**암기 요소**

- `write(int)`에서 인자의 타입은 `int`, 실제 쓰는 크기는 1바이트입니다.
- `FileOutputStream(path)`는 덮어쓰고 `FileOutputStream(path, true)`는 이어 씁니다.

## 2. 0~255와 입력 끝 · p.20

`FileInputStream.read()`는 바이트 값을 0~255 범위의 `int`로 반환합니다. 읽을 데이터가 없을 때만 `-1`을 반환합니다. `0xFF`를 먼저 `byte`로 변환하면 Java의 부호 있는 `byte` 값 `-1`이 되므로, EOF 검사는 `int`인 상태에서 합니다.

**[`FileInputStreamDemo.java`](./lecture-code/FileInputStreamDemo.java)** — 기본 샘플 `data/sample-bytes.bin`을 읽어 0부터 4까지 출력합니다. 1절에서 생성한 파일은 `java FileInputStreamDemo data/bytes-output.bin`으로 읽습니다.

<details>
<summary>FileInputStreamDemo 핵심 코드</summary>

```java
try (FileInputStream fis = new FileInputStream(path)) {
    int value;
    // 0~255는 데이터이고 -1은 읽을 바이트가 없다는 뜻이다.
    while ((value = fis.read()) != -1) System.out.println(value);
}
```

</details>

예를 들어 바이트 두 개가 `41 FF`이면 호출 결과는 `65`, `255`, `-1`입니다. 프로그램은 처음 두 값만 출력합니다. `65`를 숫자로 출력하면 `65`가 보이고, 해당 값에 문자 변환을 직접 적용하면 `A`가 보입니다. 여러 바이트가 한 문자를 이루는 인코딩의 텍스트를 처리할 때는 9.2의 `Reader`를 사용합니다.

**확인.** 바이트 `00`이 들어 있는 파일의 첫 `read()`는 `0`을 반환합니다. 다음에 읽을 바이트가 없을 때 반환되는 값은 `-1`입니다.

**암기 요소**

- 바이트 읽기 범위는 `0~255`, EOF 표지는 `-1`입니다.
- `read()`의 결과를 `int`에 저장한 상태에서 EOF를 검사합니다.

## 3. 바이트 버퍼 연결 · p.21–23

`BufferedOutputStream`은 들어온 바이트를 모아 필요할 때 아래 스트림에 보냅니다. `BufferedInputStream`은 아래 스트림에서 여러 바이트를 읽어 버퍼에 두고, 프로그램이 요구하는 만큼 돌려줄 수 있습니다. 버퍼를 붙여도 `write(int)`는 한 바이트를 보내고 `read()`의 반환 범위는 같습니다.

**[`BufferedOutputStreamDemo.java`](./lecture-code/BufferedOutputStreamDemo.java)** — 버퍼를 사용해 0부터 4까지 쓰고 `data/buffered-bytes-output.bin`을 만듭니다.

<details>
<summary>BufferedOutputStreamDemo 핵심 코드</summary>

```java
try (BufferedOutputStream bos = new BufferedOutputStream(new FileOutputStream(path))) {
    for (int i = 0; i < 5; i++) bos.write(i);
}
```

</details>

**[`BufferedInputStreamDemo.java`](./lecture-code/BufferedInputStreamDemo.java)** — `java BufferedInputStreamDemo data/buffered-bytes-output.bin`으로 실행하면 버퍼를 거쳐 같은 숫자 다섯 개를 읽습니다.

<details>
<summary>BufferedInputStreamDemo 핵심 코드</summary>

```java
try (BufferedInputStream bis = new BufferedInputStream(new FileInputStream(path))) {
    int value;
    while ((value = bis.read()) != -1) System.out.println(value);
}
```

</details>

| 경로 | 각 구성 요소의 역할 |
|---|---|
| 프로그램 → `BufferedOutputStream` → `FileOutputStream` → 파일 | 버퍼에서 모으고 파일 스트림이 저장 |
| 파일 → `FileInputStream` → `BufferedInputStream` → 프로그램 | 파일 스트림에서 읽고 버퍼에서 돌려줌 |

**확인.** 같은 값 0~4를 `FileOutputStream`과 `BufferedOutputStream`으로 쓰고 양쪽을 닫았습니다. 저장된 파일의 바이트는 같습니다. 버퍼는 아래 스트림에 요청하는 방식을 바꿉니다.

**암기 요소**

- 버퍼는 입출력을 모아 전달하며 문자 인코딩은 수행하지 않습니다.
- `flush()`는 출력을 전달하고, 바깥 스트림을 닫으면 연결된 스트림도 닫힙니다.
