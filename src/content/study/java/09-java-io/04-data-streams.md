---
title: '9.4 기본 자료형 입출력'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.24–28 · 기본 자료형을 바이트로 저장하고, 읽기·쓰기 메서드의 자료형과 순서를 맞춘다.'
updatedAt: '2026-12-04T15:13:00+09:00'
tags: ['Java', 'DataOutputStream', 'DataInputStream', '기본 자료형', 'EOFException']
---

강의자료 `Chapter 9 · Input/Output with java.io` p.24–28 해설입니다. 여러 기본 자료형을 하나의 파일에 저장한 다음 같은 순서로 읽습니다. 이 장에서 파일에 적용한 규칙을 다음 장에서는 TCP 소켓에 적용합니다.

## 1. 자료형을 바이트로 바꾸기 · p.24–26

`DataOutputStream`은 기본 자료형 값을 정해진 형식의 바이트로 바꿔 아래 `OutputStream`에 전달합니다. `DataInputStream`은 아래 `InputStream`에서 필요한 바이트 수를 읽어 값으로 되돌립니다. 파일에는 값에 해당하는 바이트가 이어집니다. 어느 위치에서 어떤 메서드를 사용할지는 쓰는 쪽과 읽는 쪽이 정합니다.

| 쓰기 메서드 | 대응 읽기 메서드 | 읽고 쓰는 크기 |
|---|---|---:|
| `writeBoolean` | `readBoolean` | 1바이트 |
| `writeByte` | `readByte` | 1바이트 |
| `writeChar` | `readChar` | 2바이트 |
| `writeDouble` | `readDouble` | 8바이트 |
| `writeFloat` | `readFloat` | 4바이트 |
| `writeInt` | `readInt` | 4바이트 |
| `writeLong` | `readLong` | 8바이트 |
| `writeShort` | `readShort` | 2바이트 |

예를 들어 `writeInt(258)`의 결과는 `00 00 01 02`입니다. 상위 바이트부터 쓰므로 `readInt()`는 이 4바이트를 순서대로 읽어 258을 돌려줍니다. `write(258)`로는 하위 바이트 `02`만 기록됩니다.

다음은 `writeInt(258)`과 `writeShort(5)`를 차례로 호출한 결과입니다. 같은 6바이트라도 읽기 메서드의 순서에 따라 값이 달라집니다.

| 읽기 순서 | 첫 호출이 소비한 바이트와 값 | 두 번째 호출이 소비한 바이트와 값 |
|---|---|---|
| `readInt()` → `readShort()` | `00 00 01 02` → 258 | `00 05` → 5 |
| `readShort()` → `readInt()` | `00 00` → 0 | `01 02 00 05` → 16,908,293 |

두 순서 모두 스트림에서 6바이트를 전부 소비합니다. 두 번째 경우처럼 예외 없이 끝나도 값이 어긋날 수 있으므로 성공 여부와 함께 출력 값도 확인합니다.

**확인.** `writeInt(258)` 뒤에 `writeShort(5)`로 썼습니다. 첫 호출을 `readShort()`로 바꾸면 시작의 `00 00`을 읽어 0이 반환됩니다. 이후 읽기 시작 위치도 2바이트 어긋납니다.

**암기 요소**

- `writeInt` ↔ `readInt`처럼 자료형과 순서를 맞춥니다.
- `write(int)`는 1바이트, `writeInt(int)`는 4바이트입니다.

## 2. 자료형을 정해진 순서로 저장 · p.27

**[`DataOutputStreamDemo.java`](./lecture-code/DataOutputStreamDemo.java)** — `data/typed-output.bin`에 `false`, 바이트의 최댓값, `'A'`, 그리고 나머지 기본 자료형 값을 저장합니다. 아래 `FileOutputStream`은 파일에 기록하고, 바깥 `DataOutputStream`이 값마다 몇 바이트를 보낼지 정합니다.

<details>
<summary>DataOutputStreamDemo 핵심 코드</summary>

```java
try (DataOutputStream dos = new DataOutputStream(new FileOutputStream(path))) {
    // 읽는 쪽도 여기 나열된 자료형 순서대로 호출한다.
    dos.writeBoolean(false);
    dos.writeByte(Byte.MAX_VALUE);
    dos.writeChar('A');
    dos.writeDouble(Double.MAX_VALUE);
    dos.writeFloat(Float.MAX_VALUE);
    dos.writeInt(Integer.MAX_VALUE);
    dos.writeLong(Long.MAX_VALUE);
    dos.writeShort(Short.MAX_VALUE);
}
```

</details>

| 값의 순서 | boolean | byte | char | double | float | int | long | short |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 시작 위치(바이트) | 0 | 1 | 2 | 4 | 12 | 16 | 20 | 28 |
| 크기(바이트) | 1 | 1 | 2 | 8 | 4 | 4 | 8 | 2 |

**확인.** `'A'` 다음의 `double`은 네 번째 값이며 바이트 오프셋 4에서 시작합니다. 앞의 `boolean`, `byte`, `char`가 1+1+2바이트를 차지합니다.

**암기 요소**

- 형식은 `DataOutputStream`이 만들고 저장 경로는 `FileOutputStream`이 결정합니다.
- 바깥 스트림을 `try-with-resources`로 닫으면 연결된 파일 스트림도 닫힙니다.

## 3. 같은 순서로 읽고 EOF 처리 · p.28

**[`DataInputStreamDemo.java`](./lecture-code/DataInputStreamDemo.java)** — 기본 샘플 `data/sample-typed.bin`을 읽습니다. 직접 만든 파일을 확인할 때는 두 번째 명령에 파일 경로를 넘깁니다.

```powershell
java DataOutputStreamDemo
java DataInputStreamDemo data/typed-output.bin
```

<details>
<summary>DataInputStreamDemo 핵심 코드</summary>

```java
try (DataInputStream dis = new DataInputStream(new FileInputStream(path))) {
    System.out.println("Boolean : " + dis.readBoolean());
    System.out.println("Byte.MAX_VALUE : " + dis.readByte());
    System.out.println("Character : " + dis.readChar());
    System.out.println("Double.MAX_VALUE : " + dis.readDouble());
    System.out.println("Float.MAX_VALUE : " + dis.readFloat());
    System.out.println("Integer.MAX_VALUE : " + dis.readInt());
    System.out.println("Long.MAX_VALUE : " + dis.readLong());
    System.out.println("Short.MAX_VALUE : " + dis.readShort());
}
```

</details>

각 호출은 필요한 바이트만큼 앞으로 이동합니다. 자료형을 잘못 선택하면 앞의 바이트를 유효한 다른 값으로 읽을 수 있고, 이후 값의 시작 위치도 달라질 수 있습니다. `readInt()`가 4바이트를 채우기 전에 스트림 끝을 만나면 `EOFException`이 발생합니다. 반대로 4바이트 `FF FF FF FF`를 모두 읽었을 때의 반환값 `-1`은 유효한 정수입니다.

**확인.** `readInt() != -1`로 반복을 끝내면 저장된 값이 `-1`일 때 아직 데이터가 남아 있어도 멈춥니다. 이 예제처럼 형식이 정해져 있으면 약속한 자료형과 개수대로 읽습니다.

**암기 요소**

- 파일 크기가 같은 경우에도 읽기·쓰기 순서를 확인합니다.
- `read()`의 `-1`과 `readInt()`의 `EOFException`은 다른 종료 신호입니다.
