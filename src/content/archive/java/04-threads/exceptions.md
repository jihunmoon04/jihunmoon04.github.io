---
title: "Java 예외 처리: 예외가 전파되는 경로"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 01"
summary: "예외를 정의하고, 예외가 발생한 뒤 실행이 어디로 이동하는지와 try, catch, finally, throws의 역할을 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "예외"]
---

**예외**(exception)는 프로그램이 실행되는 동안 정상적인 진행을 막는 문제가 생겼음을 나타내는 객체다. 0으로 나누거나 없는 파일을 열 때 발생한다. **예외 처리**는 예외를 받아 프로그램이 중단되지 않게 하는 것이다.

이 글은 예외가 발생한 뒤 **실행이 어디로 이동하는지**를 중심으로 예외 처리 문법을 설명한다.

## try와 catch

**`try` 블록**에는 예외가 생길 수 있는 코드를, **`catch` 블록**에는 예외를 받았을 때 실행할 코드를 적는다. `catch`의 괄호에는 받을 예외의 타입을 적는다.

```java
try {
    // 예외가 생길 수 있는 코드
} catch (ArithmeticException e) {
    // ArithmeticException이 발생했을 때 실행
}
```

`try` 안에서 예외가 발생하면 남은 문장은 실행하지 않고 `catch`로 이동한다. `catch`를 마친 뒤에는 예외가 발생한 자리로 돌아가지 않고 `try-catch` **다음 문장**으로 넘어간다. 예외가 없으면 `catch`를 건너뛴다.

`catch`는 적은 타입과 그 자식 타입의 예외를 받는다. 여러 개를 적을 때는 자식 타입을 먼저 적어야 한다. 부모 타입이 앞에 있으면 뒤의 `catch`에 도달할 수 없어 컴파일 오류가 난다.

## 예외의 전파

예외가 발생한 메서드에 받을 `catch`가 없으면 그 메서드는 즉시 끝나고, 예외는 **호출한 메서드**로 전달된다. 이를 **전파**(propagation)라고 한다. 받을 `catch`를 찾을 때까지 호출한 쪽으로 계속 올라간다.

```java
static int share(int total, int people) {
    return total / people;
}

static void report(int people) {
    System.out.println(people + "명 계산 시작");
    int each = share(10000, people);
    System.out.println("한 사람당 " + each + "원");
}

public static void main(String[] args) {
    try {
        report(4);
        report(0);
        report(5);
    } catch (ArithmeticException e) {
        System.out.println("잡은 예외: " + e.getMessage());
    }
    System.out.println("다음 작업");
}
```

```text
4명 계산 시작
한 사람당 2500원
0명 계산 시작
잡은 예외: / by zero
다음 작업
```

`report(0)`에서의 이동 경로는 다음과 같다.

| 위치 | 일어나는 일 |
|---|---|
| `share()` | 나눗셈에서 예외 발생. 받을 `catch`가 없어 값을 돌려주지 못하고 끝난다 |
| `report()` | `each`에 대입하지 못하고 끝난다. "한 사람당"은 출력되지 않는다 |
| `main()` | `catch`가 예외를 받는다. `try`에 남은 `report(5)`는 실행되지 않는다 |

`main()`에서도 받지 못하면 예외 정보가 출력되고 그 스레드가 끝난다.

## finally

**`finally` 블록**은 예외가 발생했는지와 관계없이 `try`를 벗어날 때 실행되는 블록이다. 열어 둔 파일을 닫는 것처럼 반드시 해야 하는 정리 작업에 쓴다.

```java
static String divide(int people) {
    try {
        return "몫 " + share(10000, people);
    } catch (ArithmeticException e) {
        return "계산 불가";
    } finally {
        System.out.println("finally 실행");
    }
}
```

`return`이 있어도 `finally`를 실행한 다음 메서드가 끝난다. `divide(4)`와 `divide(0)` 모두 "finally 실행"이 먼저 출력되고 나서 결과가 돌아온다.

### 자원을 자동으로 닫기

**`try-with-resources`**는 `try`의 괄호 안에서 연 자원을 블록이 끝날 때 자동으로 닫는 문법이다. 파일이나 소켓처럼 `AutoCloseable`을 구현한 객체에 쓸 수 있다.

```java
try (BufferedReader reader = new BufferedReader(new FileReader(path))) {
    return reader.readLine();
}
```

예외가 발생해도 닫히며, 여러 개를 열었다면 연 순서의 반대로 닫는다. 이 과목의 입출력 예제는 모두 이 문법을 쓴다.

## 검사 예외와 throws

예외는 컴파일러가 처리 여부를 확인하는지에 따라 둘로 나뉜다.

| 종류 | 컴파일러의 확인 | 예 |
|---|---|---|
| **검사 예외** | 처리하거나 `throws`로 알려야 한다 | `IOException`, `InterruptedException` |
| **비검사 예외** | 확인하지 않는다 | `ArithmeticException`, `NullPointerException` |

`RuntimeException`과 `Error`, 그리고 그 자식이 비검사 예외이고 나머지는 검사 예외다.

**`throws`**는 메서드가 어떤 예외를 밖으로 전달할 수 있는지 선언하는 키워드다. 이름이 비슷한 **`throw`**는 예외를 실제로 발생시키는 문장이다.

```java
static String firstLine(String path) throws IOException {   // 전달할 수 있음을 선언
    // …
}

throw new IllegalArgumentException("0보다 커야 한다");       // 지금 발생시킨다
```

`throws IOException`이 붙은 메서드를 부르는 쪽은 `IOException`을 `catch`로 받거나, 자신도 `throws`로 선언해야 한다. 둘 다 하지 않으면 컴파일 오류다.

<details>
<summary>확인 문제 · catch에서 return하면 finally 아래의 문장은 실행될까?</summary>

```java
static void run() {
    try {
        System.out.println(100 / 0);
    } catch (ArithmeticException e) {
        System.out.println("A");
        return;
    } finally {
        System.out.println("B");
    }
    System.out.println("C");
}
```

`A`, `B`가 출력되고 `C`는 출력되지 않는다. `return`을 만나면 메서드를 끝내기 전에 `finally`를 실행한다. `finally`가 끝나면 곧바로 호출한 쪽으로 돌아가므로 그 아래의 문장에는 도달하지 않는다.

</details>

[예제 코드 내려받기](./code/exceptions.zip) · 본문의 결과는 JDK 21에서 실행해 확인했다.
