---
title: "Java 접근 제어와 인터페이스: 클래스가 공개하는 것"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 04"
summary: "접근 제어자로 내부를 숨기는 방법과 인터페이스로 제공할 기능을 약속하는 방법을 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "접근 제어", "인터페이스"]
---

**접근 제어**(access control)는 클래스의 필드와 메서드를 어느 코드까지 사용할 수 있는지 정하는 것이다. **인터페이스**(interface)는 클래스가 제공할 메서드의 이름과 형태를 정해 둔 타입이다.

접근 제어는 바깥에 **숨길 것**을, 인터페이스는 바깥에 **약속할 것**을 정한다. 이 글은 이 두 가지를 통해 클래스가 무엇을 공개하는지 설명한다.

## 접근 제어자

접근 범위는 필드나 메서드 앞에 적는 접근 제어자로 정한다.

| 접근 제어자 | 같은 클래스 | 같은 패키지 | 다른 패키지의 자식 | 그 밖 |
|---|:---:|:---:|:---:|:---:|
| `public` | O | O | O | O |
| `protected` | O | O | O* | |
| (생략) | O | O | | |
| `private` | O | | | |

**패키지**는 관련된 클래스를 묶는 이름 공간이다. 표의 "같은 패키지"는 멤버를 **선언한 클래스**의 패키지를 말한다. 자식 클래스와 같은 패키지에 있다고 해서 부모의 `protected` 멤버를 쓸 수 있는 것은 아니다.

`*` 다른 패키지의 자식은 **자신이 물려받은 멤버**로만 접근할 수 있다. 부모가 `Parent`이고 자식이 `Child`라면, `Child`의 코드에서 `this.code`는 쓸 수 있지만 `Parent` 타입 변수 `p`의 `p.code`는 컴파일 오류다.

## 캡슐화

**캡슐화**(encapsulation)는 데이터를 숨기고 정해진 메서드로만 다루게 하는 것이다. 보통 필드를 `private`으로 두고 필요한 동작을 `public` 메서드로 제공한다.

```java
class Account {
    private int balance;

    public int getBalance() { return balance; }

    public void deposit(int amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("입금액 오류: " + amount);
        }
        balance += amount;
    }
}
```

`balance`가 공개되어 있다면 어디서든 음수를 넣을 수 있다. 캡슐화하면 값이 바뀌는 경로가 `deposit()` 하나로 좁혀지므로 규칙을 한 곳에서 지킬 수 있다.

`getBalance()`가 돌려주는 것은 `int` 값의 복사본이다. 받은 쪽에서 그 값을 바꿔도 계좌의 `balance`는 달라지지 않는다.

## 인터페이스

인터페이스에는 메서드의 이름, 매개변수, 반환 타입을 적고 보통 본문은 적지 않는다. (Java 8부터는 `default`를 붙여 기본 본문을 줄 수도 있다.) 클래스는 `implements`로 인터페이스를 구현하겠다고 선언하고, 모든 메서드의 본문을 작성한다.

```java
interface Printable {
    void print();
}

interface Saveable {
    void save();
}

class Report implements Printable, Saveable {
    private final String title;

    Report(String title) { this.title = title; }

    @Override
    public void print() { System.out.println("보고서 출력: " + title); }

    @Override
    public void save()  { System.out.println("보고서 저장: " + title); }
}
```

- 본문이 없는 인터페이스 메서드는 `public`을 적지 않아도 `public`이다. 구현하는 메서드에는 `public`을 직접 적어야 한다.
- 인터페이스로는 객체를 만들 수 없다. `new Printable()`은 컴파일 오류다.
- 같은 모양의 메서드가 있어도 `implements`로 선언하지 않으면 그 인터페이스를 구현한 것으로 보지 않는다.

클래스는 `extends`로 부모를 하나만 둘 수 있지만 인터페이스는 여러 개 구현할 수 있다.

## 인터페이스 타입의 변수

인터페이스도 타입이므로 변수를 선언할 수 있다. 이 변수에는 그 인터페이스를 구현한 객체라면 무엇이든 담을 수 있다. 서로 상속 관계가 없는 `Report`와 `Photo`도 `Printable`을 구현했다면 함께 다룰 수 있다.

```java
static void printAll(Printable[] targets) {
    for (Printable target : targets) target.print();
}

printAll(new Printable[] {new Report("실험 결과"), new Photo()});
// 보고서 출력: 실험 결과
// 사진 출력
```

인터페이스 타입 변수로는 **그 인터페이스에 있는 메서드만** 부를 수 있다. 객체가 다른 메서드를 가지고 있어도 마찬가지다.

| `Report` 객체를 담은 변수 | `print()` | `save()` |
|---|:---:|:---:|
| `Report r` | O | O |
| `Printable p` | O | 컴파일 오류 |
| `Saveable s` | 컴파일 오류 | O |

`printAll()`은 받은 객체가 보고서인지 사진인지 알 필요가 없다. `print()`를 제공한다는 약속만 사용한다. 호출할 메서드가 정해지는 과정은 [상속과 다형성](/archive/java/02-objects/inheritance-and-polymorphism)에서 설명한 규칙과 같다.

<details>
<summary>확인 문제 · Printable을 구현하면서 void print()에 public을 빠뜨리면?</summary>

컴파일 오류다. 인터페이스의 `print()`는 `public`인데, 접근 제어자를 생략한 구현은 같은 패키지에서만 쓸 수 있다. `Printable` 타입으로는 어디서든 부를 수 있어야 하므로, 구현하는 메서드의 접근 범위를 인터페이스보다 좁힐 수 없다.

</details>

[예제 코드 내려받기](./code/interfaces.zip) · 본문의 결과와 컴파일 오류는 JDK 21에서 확인했다.
