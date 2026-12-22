---
title: "Java 생성자와 this, static"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 02"
summary: "생성자와 this, static을 정의하고, 객체마다 따로 있는 것과 클래스에 하나만 있는 것을 구분한다."
updatedAt: 2026-12-22
tags: ["Java", "생성자", "static"]
---

**생성자**(constructor)는 `new`로 만든 객체를 초기화하는 코드다. **`this`**는 생성자나 메서드가 지금 다루고 있는 객체를 가리키는 참조다. **`static`**은 필드나 메서드를 객체가 아닌 클래스에 속하게 하는 키워드다.

클래스의 멤버는 객체마다 따로 있는 **인스턴스 멤버**와 클래스에 하나만 있는 **static 멤버**로 나뉜다. 이 글은 이 구분을 기준으로 객체의 초기화와 `static`의 동작을 설명한다.

## 생성자

생성자는 클래스와 이름이 같고 반환 타입이 없다. 매개변수가 다르면 여러 개 둘 수 있다. 이 글에서는 좌석표 `Ticket`을 예로 든다.

```java
class Ticket {
    private static int issued = 0;   // 클래스에 하나

    private final int number;        // 객체마다 하나씩
    private final String seat;
    private final int price;

    Ticket(String seat) {
        this(seat, 10000);
    }

    Ticket(String seat, int price) {
        issued++;
        this.number = issued;
        this.seat = seat;
        this.price = price;
    }
}
```

생성자를 하나도 적지 않으면 컴파일러가 매개변수 없는 **기본 생성자**를 넣어 준다. 하나라도 적으면 넣어 주지 않으므로, `Ticket`은 `new Ticket()`으로 만들 수 없다.

## this로 필드 가리키기

매개변수와 필드의 이름이 같으면 이름만 적었을 때 매개변수를 뜻한다. 필드는 `this.`을 붙여 구분한다.

```java
this.price = price;   // 필드 = 매개변수
price = price;        // 매개변수에 자기 자신을 대입. 필드는 그대로 0
```

두 번째 줄처럼 `this`를 빠뜨려도 컴파일은 된다. 필드가 초기화되지 않은 채 실행되므로 찾기 어려운 실수다.

## this(...)로 생성자 연결하기

**`this(...)`**는 같은 클래스의 다른 생성자를 호출한다. 초기화 코드를 한 곳에만 두려고 쓴다. JDK 21에서는 생성자의 첫 문장이어야 한다.

`new Ticket("A1")`은 다음 순서로 실행된다.

1. `Ticket(String)`에 들어가 `this("A1", 10000)`을 호출한다.
2. `Ticket(String, int)`가 필드를 모두 초기화한다.
3. `Ticket(String)`으로 돌아와 남은 문장을 실행한다.

생성자가 두 번 실행되지만 객체는 하나다. 객체를 만드는 것은 `new`이고, `this(...)`는 그 객체의 초기화를 다른 생성자에 맡길 뿐이다. 부모 클래스의 생성자를 부르는 `super(...)`는 [상속과 다형성](/archive/java/02-objects/inheritance-and-polymorphism)에서 다룬다.

## static 필드

**`static` 필드**는 클래스에 하나만 있고 모든 객체가 함께 쓰는 필드다. 객체를 새로 만들어도 다시 초기화되지 않는다.

```java
Ticket a = new Ticket("A1");
Ticket b = new Ticket("B2", 15000);
```

| 시점 | `issued` (static) | `a.number` | `b.number` |
|---|---:|---:|---:|
| 시작 | 0 | | |
| `a` 생성 후 | 1 | 1 | |
| `b` 생성 후 | 2 | 1 | 2 |

`issued`는 두 객체가 공유하므로 계속 누적된다. `number`는 객체마다 따로 있으므로 만들 때의 값을 유지한다.

## static 메서드

**`static` 메서드**는 특정 객체 없이 클래스 이름으로 호출하는 메서드다. `Math.random()`이 그 예다. 대상 객체가 없으므로 메서드 안에 `this`도 없다.

```java
static int getIssued() {
    return issued;                      // 가능: static 필드
}

static int wrong() {
    return price;                       // 컴파일 오류: 누구의 price인지 알 수 없다
}

static boolean isExpensive(Ticket ticket) {
    return ticket.price > 10000;        // 가능: 객체를 직접 지정했다
}
```

`static` 메서드에서 인스턴스 필드를 전혀 쓸 수 없는 것은 아니다. **어느 객체의 필드인지** 지정하면 쓸 수 있다. `main`도 `static` 메서드이므로 객체를 만든 뒤 그 참조로 인스턴스 메서드를 부른다.

<details>
<summary>확인 문제 · 만들어진 객체의 수와 created의 값은?</summary>

```java
class Counter {
    static int created = 0;
    int value;

    Counter() {
        this(5);
        created++;
    }

    Counter(int value) {
        this.value = value;
        created++;
    }
}

new Counter();
new Counter(7);
```

객체는 2개, `created`는 3이다. 객체의 수는 `new`의 횟수로 세고, `created`는 `created++`가 실행된 횟수로 센다. 첫 번째 객체를 만들 때는 두 생성자가 모두 실행되어 2가 늘고, 두 번째 객체에서 1이 더 늘어난다.

</details>

[예제 코드 내려받기](./code/constructors.zip) · 본문의 결과는 JDK 21에서 실행해 확인했다.
