---
title: "Java 입출력 스트림과 버퍼"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 01"
summary: "스트림과 버퍼를 정의하고, 바이트와 문자를 다루는 스트림을 구분해 필요한 기능을 겹쳐 쓰는 방법을 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "입출력", "스트림"]
---

**스트림**(stream)은 데이터가 한 방향으로 차례대로 흐르는 통로다. 파일, 키보드, 네트워크처럼 상대가 달라도 프로그램은 같은 방식으로 읽고 쓸 수 있다. 방향은 프로그램을 기준으로 정한다. 프로그램으로 들어오면 **입력**, 프로그램에서 나가면 **출력**이다.

이 글은 스트림을 데이터의 단위에 따라 구분하고, 버퍼처럼 필요한 기능을 겹쳐 쓰는 방법을 설명한다.

## 바이트 스트림과 문자 스트림

파일에 저장되는 것은 결국 바이트다. **문자 스트림**은 바이트와 문자 사이의 변환을 대신해 주는 스트림이다. 이 변환 규칙을 **문자 인코딩**이라고 하며, UTF-8이 대표적이다.

| | 입력 | 출력 | 한 번에 다루는 단위 |
|---|---|---|---|
| 바이트 스트림 | `InputStream` | `OutputStream` | 바이트 |
| 문자 스트림 | `Reader` | `Writer` | 문자 |

파일을 다룰 때는 앞에 `File`이 붙은 `FileInputStream`, `FileOutputStream`, `FileReader`, `FileWriter`를 쓴다. 이미지처럼 문자가 아닌 데이터는 바이트 스트림, 글은 문자 스트림이 알맞다.

`한글A`를 UTF-8로 저장한 파일을 두 방식으로 읽으면 차이가 드러난다.

| 읽는 방법 | `read()`가 돌려주는 값 |
|---|---|
| `FileInputStream` | `237 149 156 234 184 128 65` (7바이트) |
| `FileReader` (UTF-8) | `한` `글` `A` (3문자) |

## read()와 파일의 끝

`read()`는 하나를 읽어 `int`로 돌려주고, 더 읽을 것이 없으면 `-1`을 돌려준다.

```java
int value;
while ((value = in.read()) != -1) {
    System.out.print((char) value);
}
```

반환 타입이 `byte`나 `char`가 아니라 `int`인 것은 데이터와 끝을 구분하기 위해서다. 바이트는 0부터 255까지의 값으로 돌려주므로 `-1`과 겹치지 않는다. `char`로 바꾸는 것은 `-1`인지 검사한 다음이어야 한다.

## 버퍼

**버퍼**(buffer)는 데이터를 잠시 모아 두는 메모리 공간이다. 파일이나 네트워크에 접근하는 일은 메모리를 다루는 일보다 훨씬 느리므로, 모아서 한꺼번에 처리하면 접근 횟수를 줄일 수 있다.

1바이트씩 10,000번 쓰면서 실제 출력 스트림이 몇 번 불리는지 세어 보았다.

| 방법 | 실제 출력 횟수 |
|---|---:|
| 직접 쓰기 | 10,000 |
| `BufferedOutputStream`으로 감싸기 | 2 |

기본 버퍼가 8,192바이트이므로 가득 찼을 때 한 번, 닫을 때 남은 것을 한 번 내보낸다.

### flush()와 close()

버퍼에 쓴 데이터는 아직 상대에게 도착하지 않았을 수 있다.

- **`flush()`**는 버퍼에 남은 데이터를 내보낸다. 스트림은 계속 쓸 수 있다.
- **`close()`**는 남은 데이터를 내보낸 뒤 스트림을 닫는다.

파일은 `close()`로 충분하지만, 네트워크에서는 연결을 유지한 채 메시지를 보내야 하므로 `flush()`가 필요하다.

## 스트림 겹쳐 쓰기

스트림은 다른 스트림을 감싸 기능을 더할 수 있다. 안쪽은 데이터가 오가는 곳을, 바깥쪽은 추가할 기능을 맡는다.

```java
try (BufferedReader in = new BufferedReader(
        new FileReader("note.txt", StandardCharsets.UTF_8))) {
    String line;
    while ((line = in.readLine()) != null) {
        System.out.println(line);
    }
}
```

`FileReader`가 파일에서 문자를 읽고, `BufferedReader`가 버퍼와 `readLine()`을 더한다. `readLine()`은 줄바꿈 문자를 뺀 한 줄을 돌려주며, 끝에 도달하면 `-1`이 아니라 `null`을 돌려준다. 바깥쪽을 닫으면 안쪽도 함께 닫힌다.

`FileWriter`는 기존 파일을 덮어쓴다. 이어 쓰려면 파일을 여는 안쪽 스트림에 `true`를 넘긴다. `new FileWriter(path, true)`처럼 쓴다.

## 기본 자료형 읽고 쓰기

**`DataOutputStream`**과 **`DataInputStream`**은 `int`나 `double` 같은 기본 자료형을 정해진 바이트 형식으로 쓰고 읽는 스트림이다.

```java
out.writeInt(258);       // 4바이트: 0 0 1 2
out.writeBoolean(true);  // 1바이트
out.writeDouble(3.5);    // 8바이트

int n = in.readInt();
boolean ok = in.readBoolean();
double d = in.readDouble();
```

저장된 바이트에는 타입 정보가 없다. 그래서 **쓴 것과 같은 타입, 같은 순서**로 읽어야 한다. 읽는 도중에 데이터가 끝나면 `EOFException`이 발생한다. 정수 `-1`도 정상적인 값일 수 있으므로 `-1`로 끝을 알리지 않는다.

<details>
<summary>확인 문제 · writeInt(258)로 쓴 데이터를 readShort()로 두 번 읽으면?</summary>

`0`과 `258`이다. `writeInt(258)`은 `0 0 1 2`의 4바이트를 쓴다. `readShort()`는 2바이트씩 읽으므로 첫 번째는 `0 0`, 두 번째는 `1 2`를 읽는다. `1 × 256 + 2 = 258`이다. 타입을 다르게 읽어도 오류가 나지 않고 엉뚱한 값이 나올 수 있다.

</details>

[예제 코드 내려받기](./code/streams.zip) · 본문의 결과는 JDK 21에서 실행해 확인했다.
