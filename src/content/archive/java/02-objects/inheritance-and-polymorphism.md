---
title: "Java 상속과 다형성: 선언 타입과 실제 객체 구분하기"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 03"
summary: "상속, 재정의, 다형성의 뜻을 정의하고, 부모 타입 변수로 자식 객체를 다룰 때 호출할 메서드가 정해지는 과정을 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "상속", "다형성"]
---

**상속**은 기존 클래스의 필드와 메서드를 물려받아 새 클래스를 정의하는 것이다. **다형성**은 같은 타입의 변수로 여러 종류의 객체를 다루면서, 같은 메서드를 호출해도 객체마다 자기 방식으로 동작하게 하는 성질이다.

Java의 다형성은 상속과 메서드 재정의 위에서 동작한다. 이 글은 상속과 재정의를 먼저 정의하고, 부모 타입 변수로 자식 객체의 메서드를 호출할 때 어떤 코드가 실행되는지 설명한다.

## 상속

상속은 `extends`로 선언한다. 물려주는 쪽을 **부모 클래스**, 물려받는 쪽을 **자식 클래스**라고 한다. 자식 객체는 부모에 정의된 필드도 함께 가지며, 부모의 종류 가운데 하나로 취급된다.

이 글에서는 메시지를 나타내는 `Message`와, 이를 상속한 사진 메시지 `Photo`를 예로 든다.

```java
class Message {
    private final String sender;

    Message(String sender) { this.sender = sender; }

    String describe() { return sender + "의 메시지"; }
}

class Photo extends Message {
    private final int width;

    Photo(String sender) { this(sender, 800); }

    Photo(String sender, int width) {
        super(sender);
        this.width = width;
    }

    @Override
    String describe() {
        return super.describe() + " · 사진 " + width + "px";
    }

    String zoom() { return (width * 2) + "px로 확대"; }
}
```

`Photo`는 `sender`를 물려받고, `width`와 `zoom()`을 추가했다. `describe()`는 자기에게 맞게 다시 정의했다.

## 메서드 재정의

**재정의**(overriding)는 부모에게 물려받은 인스턴스 메서드를 자식 클래스에서 다시 구현하는 것이다. 메서드 이름과 매개변수 목록이 같아야 한다. 위 예제의 `describe()`가 여기에 해당한다. 부모의 구현이 필요하면 `super.describe()`로 부른다.

이름은 같지만 매개변수 목록이 다르면 **오버로딩**(overloading)이다. 이때는 부모의 메서드를 대체하지 않고 별개의 메서드가 하나 더 생긴다. `@Override`를 붙여 두면 재정의가 아닌 경우 컴파일러가 오류로 알려 준다.

## 선언 타입과 실제 객체

자식 객체는 부모 타입 변수에 담을 수 있다.

```java
Message m = new Photo("수진");
```

이때 변수와 객체의 타입을 구분해서 불러야 한다.

- **선언 타입**은 변수를 선언할 때 적은 타입이다. `m`의 선언 타입은 `Message`다.
- **실제 객체의 타입**은 `new`로 만든 클래스다. `m`이 가리키는 객체의 타입은 `Photo`다.

`Message n = m;`처럼 참조를 복사하면 같은 객체를 가리키는 변수가 하나 늘어난다. 객체는 여전히 `Photo` 하나다.

## 호출할 메서드가 정해지는 과정

인스턴스 메서드 호출은 두 단계로 처리된다.

1. **컴파일할 때** 선언 타입에 그 메서드가 있는지 확인한다. 없으면 컴파일 오류다.
2. **실행할 때** 실제 객체의 클래스에서 재정의된 구현을 찾아 실행한다. 이를 **동적 바인딩**이라고 한다.

![변수 선언과 호출을 고르면 두 단계의 결과를 따로 보여 준다.](./figures/dispatch.html)

앞에서 만든 `m`에 적용하면 다음과 같다.

| 호출 | 컴파일: `Message`에 있는가 | 실행: `Photo`의 구현 | 결과 |
|---|---|---|---|
| `m.describe()` | 있음 | 재정의한 `describe()` | `수진의 메시지 · 사진 800px` |
| `m.zoom()` | 없음 | | 컴파일 오류 |

객체가 `Photo`인데도 `m.zoom()`을 부를 수 없는 이유는 1단계가 객체를 보지 않기 때문이다. 선언 타입은 **무엇을 부를 수 있는지**를, 실제 객체는 **어떤 구현이 실행되는지**를 정한다. 인터페이스 타입 변수에도 같은 규칙이 적용된다.

## 다형성

다형성을 이용하면 호출하는 쪽이 객체의 구체적인 종류를 몰라도 된다. 부모 타입 배열에 여러 객체를 담고 같은 메서드를 호출하면, 동적 바인딩에 따라 각자의 구현이 실행된다.

```java
Message plain = new Message("도윤");
for (Message each : new Message[] {plain, m}) {
    System.out.println(each.describe());
}
```

```text
도윤의 메시지
수진의 메시지 · 사진 800px
```

나중에 `Video extends Message`를 추가해도 반복문은 고칠 필요가 없다. 종류를 구분하는 `if`를 늘리는 대신, 각 클래스가 자기 `describe()`를 가진다.

## 참조 형변환과 instanceof

**참조 형변환**은 같은 객체를 다른 타입의 참조로 다루는 것이다. 객체 자체는 바뀌지 않는다.

- **업캐스팅**은 자식 타입 참조를 부모 타입으로 바꾸는 것이다. `Message m = new Photo("수진");`처럼 자동으로 이루어진다.
- **다운캐스팅**은 부모 타입 참조를 자식 타입으로 바꾸는 것이다. `(Photo) m`처럼 직접 적어야 한다.

자식에만 있는 메서드를 부르려면 다운캐스팅이 필요하다. 컴파일러는 부모 타입 변수에 자식 객체가 들어 있을 가능성이 있으므로 이를 허용하고, 실행할 때 실제 객체를 검사한다. 맞지 않으면 `ClassCastException`이 발생한다.

| 코드 | 실제 객체 | 결과 | 정해지는 시점 |
|---|---|---|---|
| `m.zoom()` | `Photo` | 컴파일 오류 | 컴파일 |
| `((Photo) m).zoom()` | `Photo` | `1600px로 확대` | 실행 |
| `((Photo) plain).zoom()` | `Message` | `ClassCastException` | 실행 |

**`instanceof`**는 객체를 어떤 타입으로 다룰 수 있는지 검사하는 연산자다. 클래스가 정확히 일치하는지를 묻는 것이 아니므로, `Photo` 객체는 `Message` 검사도 통과한다. `null`은 항상 `false`다.

```java
m instanceof Message      // true
m instanceof Photo        // true
plain instanceof Photo    // false

if (m instanceof Photo p) {   // Java 16부터: 검사와 형변환을 한 번에
    p.zoom();
}
```

## 상속에서의 생성자

**생성자**는 새로 만든 객체를 초기화하는 코드다. 생성자는 상속되지 않으며, 자식 생성자는 부모 쪽 필드를 초기화하기 위해 부모 생성자를 먼저 실행한다.

- `super(...)`는 부모 클래스의 생성자를 호출한다. 생략하면 매개변수가 없는 `super()`가 들어간다.
- `this(...)`는 같은 클래스의 다른 생성자를 호출한다.

호출된 생성자가 끝나면 호출한 생성자로 돌아와 나머지를 실행한다. 각 생성자의 끝에 출력문을 넣고 `new Photo("수진")`을 실행하면 순서는 다음과 같다.

| 순서 | 일어나는 일 | 출력 |
|---:|---|---|
| 1 | `Photo(String)`에서 `this(sender, 800)` 호출 | |
| 2 | `Photo(String, int)`에서 `super(sender)` 호출 | |
| 3 | `Message(String)` 실행 | `Message(String)` |
| 4 | `Photo(String, int)`로 돌아와 나머지 실행 | `Photo(String, int)` |
| 5 | `Photo(String)`으로 돌아와 나머지 실행 | `Photo(String)` |

생성자가 세 번 실행됐지만 만들어진 객체는 `Photo` 하나다. 세 생성자의 `this`는 모두 그 객체를 가리킨다. `super(...)`가 부모 객체를 따로 만드는 것은 아니다.

## 상속과 private

**`private`**은 멤버를 선언한 클래스 안의 코드만 그 멤버에 접근할 수 있게 하는 접근 제어자다. 기준은 객체의 타입이 아니라 **코드가 적힌 클래스**다.

`sender`는 `Message`의 `private` 필드다. `Photo` 객체에도 `sender`가 들어 있지만 `Photo` 클래스의 코드는 직접 읽을 수 없다.

```java
// Photo 클래스 안
this.sender              // 컴파일 오류
((Message) this).sender  // 컴파일 오류
super.describe()         // 가능: Message의 코드가 sender를 읽는다
```

부모 타입으로 형변환해도 코드가 적힌 위치는 그대로 `Photo`이므로 결과가 같다.

## 동적 바인딩이 적용되지 않는 멤버

필드와 `static` 메서드는 재정의되지 않는다. 자식이 같은 이름으로 선언하면 부모의 것을 **숨길**(hiding) 뿐이며, 어느 쪽을 쓸지는 실제 객체가 아니라 선언 타입으로 정해진다.

예제 코드에는 두 클래스에 `label` 필드를 각각 두었다.

```java
m.label              // "message"
((Photo) m).label    // "photo"
```

`static` 메서드는 객체가 아닌 클래스에 속하므로 `Message.kind()`처럼 클래스 이름으로 호출한다.

<details>
<summary>확인 문제 · 부모 생성자가 재정의된 메서드를 부르면 무엇이 출력될까?</summary>

```java
class Base {
    Base() { show(); }
    void show() { System.out.println("Base"); }
}

class Derived extends Base {
    private int size = 7;
    @Override void show() { System.out.println("size = " + size); }
}

new Derived().show();
```

`size = 0`과 `size = 7`이 차례로 출력된다. 부모 생성자도 자식 객체를 대상으로 실행된다. `Base` 생성자 안에서도 실제 객체는 `Derived`이므로 `Derived`의 `show()`가 실행된다. 그런데 `size = 7`이라는 초기화는 부모 생성자가 끝난 뒤에 이루어진다. 첫 호출은 기본값 0을 읽는다. 생성자에서 재정의할 수 있는 메서드를 부르지 않는 편이 좋은 이유다.

</details>

[예제 코드 내려받기](./code/polymorphism.zip) · `MessageDemo`는 본문에서 컴파일되는 호출을 모두 실행하고, `EarlyCall`은 확인 문제의 코드다. JDK 21에서 실행한 결과를 본문에 옮겼다.
