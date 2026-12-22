---
title: "Java 제어 흐름: switch와 라벨 break·continue"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 02"
summary: "switch 문과 break, continue, 라벨을 정의하고, 각 문장을 만났을 때 실행 위치가 어디로 옮겨 가는지 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "switch", "반복문"]
---

**제어 흐름**(control flow)은 프로그램의 문장이 실행되는 순서다. 문장은 위에서 아래로 실행되지만 조건문과 반복문이 그 순서를 바꾼다.

이 글은 그중 실행 위치를 옮기는 규칙을 혼동하기 쉬운 `switch` 문과 `break`, `continue`를 설명한다. 각 문장을 만나면 **다음에 어느 줄이 실행되는지**를 기준으로 살펴본다.

## switch 문

**`switch` 문**은 값 하나를 여러 `case`와 비교해 일치하는 위치로 이동하는 조건문이다. 일치하는 `case`가 없으면 `default`로 이동한다.

```java
switch (level) {
    case 1:
        System.out.print("일반 ");
    case 2:
        System.out.print("우대 ");
        break;
    default:
        System.out.print("기타 ");
}
System.out.println("끝");
```

| `level` | 이동하는 위치 | 출력 |
|---:|---|---|
| 1 | `case 1` | `일반 우대 끝` |
| 2 | `case 2` | `우대 끝` |
| 3 | `default` | `기타 끝` |

`case`는 실행을 **시작할 위치**만 정한다. 끝나는 위치를 정하는 것은 `break`다. `level`이 1일 때는 `break`가 없어 `case 2`의 문장까지 이어서 실행된다. 이를 **폴스루**(fall-through)라고 한다.

### 사용할 수 있는 값

비교할 값의 타입은 `byte`, `short`, `char`, `int`, `String`, 열거형(`enum`)이다. `long`, `float`, `double`, `boolean`은 JDK 21에서 컴파일 오류다.

`case`에는 컴파일할 때 값이 정해지는 상수만 쓸 수 있다.

```java
int a = 1;
final int B = 2;
switch (level) {
    case a:  break;     // 컴파일 오류: 변수
    case B:  break;     // 가능: 상수
}
```

### 화살표를 쓰는 switch

Java 14부터는 `case 값 ->` 형태를 쓸 수 있다. 일치하는 `case` 하나만 실행하고 끝나므로 폴스루가 생기지 않으며, 결과를 값으로 돌려줄 수도 있다.

```java
String name = switch (level) {
    case 1 -> "일반";
    case 2 -> "우대";
    default -> "기타";
};
```

## break와 continue

반복문 안에서 두 문장의 뜻은 다음과 같다.

- **`break`**는 자신을 둘러싼 가장 안쪽 반복문을 끝낸다. 그 반복문의 다음 문장으로 이동한다.
- **`continue`**는 이번 회차만 끝낸다. 가장 안쪽 반복문의 다음 회차로 이동하며, `for` 문에서는 증감식부터 실행한다.

반복문이 겹쳐 있어도 둘은 **안쪽 반복문 하나**에만 작용한다.

## 라벨

**라벨**(label)은 문장 앞에 붙이는 이름이다. 반복문에 라벨을 붙이면 `break`와 `continue`가 바깥 반복문에 작용하게 할 수 있다.

```java
outer:
for (int row = 1; row <= 3; row++) {
    for (int col = 1; col <= 3; col++) {
        if (col == 2) /* 여기에 들어갈 문장 */;
        System.out.print(row + "-" + col + " ");
    }
    System.out.print("| ");
}
```

주석 자리에 네 문장을 각각 넣으면 결과가 다음과 같이 달라진다.

| 문장 | 다음에 실행되는 곳 | 출력 |
|---|---|---|
| `break` | 안쪽 `for` 다음의 `print("\| ")` | `1-1 \| 2-1 \| 3-1 \|` |
| `continue` | 안쪽 `for`의 `col++` | `1-1 1-3 \| 2-1 2-3 \| 3-1 3-3 \|` |
| `break outer` | 바깥 `for` 다음 | `1-1` |
| `continue outer` | 바깥 `for`의 `row++` | `1-1 2-1 3-1` |

`continue outer`는 안쪽 반복문의 남은 회차뿐 아니라 안쪽 반복문 뒤에 있는 `print("| ")`도 건너뛴다. 출력에 `|`가 없는 이유다.

## 반복문 안의 switch

`break`는 `switch`에도 쓰이므로 반복문 안에 `switch`가 있으면 주의해야 한다. 이때의 `break`는 `switch`만 끝내고 반복은 계속된다.

```java
int n = 0;
while (n < 3) {
    switch (n) {
        case 1:  break;                        // switch만 끝낸다
        default: System.out.print(n + " ");
    }
    n++;
}
// 출력: 0 2
```

반복문까지 끝내려면 `while`에 라벨을 붙이고 `break 라벨`을 쓴다.

<details>
<summary>확인 문제 · 다음 코드의 출력은?</summary>

```java
char c = 'A';
outer:
while (c < 'G') {
    for (int i = 0; i < 2; i++) {
        System.out.print(c++);
        if (c == 'D') continue outer;
    }
    System.out.print("/");
}
```

`AB/CDE/FG/`다. `c++`는 현재 문자를 출력하고 나서 `c`를 다음 문자로 바꾼다. `C`를 출력하면 `c`가 `D`가 되어 `continue outer`가 실행되고, `/`를 출력하지 않은 채 `while`의 조건 검사로 간다. 마지막 회차는 `c`가 `F`일 때 시작하므로 `G`까지 출력한 뒤 끝난다.

</details>

[예제 코드 내려받기](./code/flow.zip) · 본문의 결과는 JDK 21에서 실행해 확인했다.
