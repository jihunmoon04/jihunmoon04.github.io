---
title: '7.1 예외 전파와 콘솔 입력'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.1–9 · 검사 예외를 선언하고, catch와 finally가 배열·입력 예제의 실행 순서를 어떻게 바꾸는지 추적한다.'
updatedAt: '2026-12-02T20:00:00+09:00'
tags: ["Java","예외","IOException","입력"]
---

강의자료 Chapter 7 p.1–9 해설입니다. 먼저 메서드가 정상 경로를 이어갈 수 없는 상황을 어떻게 전달하는지 살펴봅니다. 뒤이어 공의 이동, 스레드 상태와 우선순위, 타이머와 세계 시계에서 같은 예외 처리 구조를 다시 사용합니다.

아래 ZIP에는 이 장의 주석 달린 Java 소스와 실행에 필요한 파일이 들어 있습니다. 한 장씩 다른 폴더에 풉니다. 장마다 이름이 같은 `WindowDestroyer` 클래스가 있습니다.

[Chapter 7 전체 코드 ZIP](./chapter7-lecture-code.zip)

```powershell
javac -encoding UTF-8 *.java
java exCatch
```

콘솔 예제에서는 입력 뒤 Enter를 누릅니다. 뒤 기사에서 다루는 GUI 예제는 화면을 표시할 수 있는 JDK 21 환경에서 실행합니다.

## 1. 예외, throw, throws · p.1–4

메서드 실행 중 파일을 읽을 수 없거나 인덱스가 잘못된 경우, Java는 그 상황을 **예외 객체**로 전달할 수 있습니다. 호출자가 실패를 받아 회복하거나 상위 호출자에게 전달할 수 있습니다. `throw`는 예외를 실제로 던지는 문장이고, `throws`는 메서드 선언에 적는 전파 가능성입니다.

| 유형 | 예 | 호출 코드에서 확인할 점 |
|---|---|---|
| 검사 예외 | `IOException`과 그 하위의 `EOFException`·`FileNotFoundException` | 발생 가능한 검사 예외는 `catch`로 처리하거나 `throws`로 선언합니다. |
| 비검사 예외 | `RuntimeException` 계열의 `NullPointerException`·`ArrayIndexOutOfBoundsException`·`ArithmeticException` | 컴파일러는 명시적인 처리나 전파 선언을 요구하지 않습니다. |

```java
public static void main(String[] args) throws IOException {
    int value = System.in.read();            // 한 바이트를 int로 읽는다.
    if (value != -1) {
        System.out.println((char) value);     // ASCII 문자로 동작을 확인할 수 있다.
    }
}
```

**[`exThrows1.java`](./lecture-code/exThrows1.java)** — `System.in.read()`에서 한 바이트를 읽고 문자로 표시합니다. ASCII 영문자 한 글자로 확인할 수 있으며, `IOException`은 호출 지점에서 처리되지 않고 전파될 수 있습니다.

<details>
<summary>exThrows1 핵심 코드</summary>

```java
// 읽기에서 발생할 수 있는 검사 예외를 이 메서드가 전파한다고 선언한다.
public static void main(String[] args) throws IOException {
// …
// -1은 읽을 바이트가 남지 않았다는 뜻이다.
if (ch != -1) {
```

</details>

**확인.** `exThrows1`의 `main`에서 `throws IOException`을 지우려면 읽기 부분을 `try/catch`로 감싸야 합니다. `System.in.read()`가 검사 예외를 선언하기 때문입니다.

**암기 요소**

- `throw new ...`는 던지기, `throws ...`는 시그니처의 선언입니다.
- `System.in.read()`는 한 바이트 또는 입력 끝을 뜻하는 `-1`을 반환합니다.

## 2. try·catch에서 중단된 줄 찾기 · p.5

`try` 안의 문장을 순서대로 실행하다 예외가 발생하면, 그 지점 뒤의 `try` 문장들을 건너뛰고 맞는 `catch`를 찾습니다. 같은 예제라도 입력에 따라 먼저 실행한 줄과 예외 종류가 달라집니다.

| `idx` | 먼저 하는 일 | 다음 동작 |
|---|---|---|
| `1` | `str[1]`의 `Java` 출력 | `100 / 1`이 정상 계산됨 |
| `0` | `str[0]`의 `JAVA` 출력 | `100 / 0`에서 `ArithmeticException` |
| `3` | `str[3]`을 읽으려 함 | `ArrayIndexOutOfBoundsException`. 문자열 출력과 나눗셈에 도달하지 않음 |

**[`exCatch.java`](./lecture-code/exCatch.java)** — 입력 `1`은 `Java`, `0`은 `JAVA`를 먼저 출력한 뒤 0 나누기 예외, `3`은 배열 범위 예외입니다.

<details>
<summary>exCatch 핵심 코드</summary>

```java
// 배열 검사에 실패하면 바로 catch로 가고 다음 두 줄은 실행되지 않는다.
String s = str[idx];
// …
// idx가 0인 경우 앞의 문자열은 이미 출력된 상태다.
int x = 100 / idx; // idx가 0이면 ArithmeticException
// 두 예외의 공통 상위 타입으로 잡아서 콘솔에 표시한다.
} catch (RuntimeException e) {
```

</details>

**확인.** 입력이 0일 때도 `JAVA`가 출력되는 이유를 줄 순서로 설명해 보세요. 출력은 나누기를 하기 전에 이미 실행됐습니다.

**암기 요소**

- 예외가 난 문장 뒤의 `try` 문장은 건너뜁니다.
- 범위 밖 배열 접근과 정수 0 나누기 예외는 모두 `RuntimeException` 하위 타입입니다.

## 3. finally에서 공통 마무리 · p.6

정상 경로와 예외 경로 모두에서 실행할 마무리 코드를 `finally`에 둡니다. 예제에서는 인덱스가 유효하면 문자열을 출력하고, 범위를 넘으면 먼저 예외를 출력합니다. 두 경로는 종료 메시지에서 다시 만납니다. JVM을 강제로 끝내는 경우까지 `finally` 실행이 보장되는 것은 아닙니다.

**[`exFinally.java`](./lecture-code/exFinally.java)** — 정상 입력 `1`과 잘못된 인덱스 `3` 모두 마지막에 `SilHaeng JongRyo !`를 표시합니다.

<details>
<summary>exFinally 핵심 코드</summary>

```java
// 정상 출력이나 예외 처리 뒤에 공통으로 실행할 코드를 둔다.
} finally {
```

</details>

**확인.** 입력 1과 3에서 서로 다른 출력이 먼저 나오더라도 두 경우 모두 종료 메시지가 마지막에 표시됩니다.

**암기 요소**

- `try`는 실행, `catch`는 예외 처리, `finally`는 정상·예외 뒤의 공통 마무리입니다.

## 4. Ibryuk으로 문자와 숫자 받기 · p.7–9

콘솔에서 입력한 내용은 먼저 문자열로 읽습니다. 정수나 실수로 사용하려면 그 문자열을 해석하는 작업이 추가됩니다. `Ibryuk`은 프롬프트와 줄 읽기, 숫자 변환을 공통 메서드로 묶습니다.

| 메서드 | 처리 |
|---|---|
| `readString()` | BufferedReader에서 한 줄을 읽습니다. 파일 끝에서는 입력 종료를 예외로 전달합니다. |
| `munJaYul(msg)` | 프롬프트를 출력한 뒤 한 줄을 읽습니다. |
| `munJa(msg)` | 한 줄의 첫 글자를 돌려주며, 로컬 코드에서는 빈 줄이면 `'a'`를 반환합니다. |
| `jungSoo(msg)`·`silSoo(msg)` | 앞뒤 공백을 제거한 뒤 `Integer.parseInt`·`Double.parseDouble`로 변환합니다. 형식이 틀리면 다시 입력받습니다. |

**[`Ibryuk.java`](./lecture-code/Ibryuk.java)** — 실행 예제에서 공통으로 쓰는 입력 클래스입니다. 정수·실수 입력이 형식에 맞지 않으면 다시 요청하고, EOF에서는 반복을 끝냅니다.

<details>
<summary>Ibryuk 핵심 코드</summary>

```java
// 문자열의 숫자 변환에 실패했으므로 다시 입력받는다.
} catch (NumberFormatException e) {
// …
// 입력 장치 또는 스트림에서 발생한 오류를 여기서 처리한다.
} catch (IOException e) {
```

</details>

강의 코드의 각 입력 메서드 목적을 유지한 실행용 버전입니다. 숫자 형식 오류와 입력 종료를 서로 다른 경로로 처리합니다. `exCatch`의 `Ibryuk.jungSoo` 호출은 배열을 접근하는 `try` 밖에 있으므로, 그 입력 도중 전파된 예외에 같은 `catch`가 적용되지는 않습니다.

**확인.** `exCatch`에서 먼저 `x`를 입력한 뒤 1을 넣어 보세요. 숫자 변환 형식 오류는 `Ibryuk`이 처리하고, 다음 값인 1은 배열 예제로 전달됩니다.

**암기 요소**

- 문자열 → `Integer.parseInt` 또는 `Double.parseDouble`.
- 숫자 형식 실패는 `NumberFormatException`, 줄 읽기 실패는 `IOException` 계열입니다.
- 어떤 `catch`에 닿는지는 예외 발생 위치와 `try`의 범위를 함께 봅니다.
