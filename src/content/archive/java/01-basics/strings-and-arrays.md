---
title: "Java 문자열과 배열: 비교와 복사"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 03"
summary: "문자열과 배열이 객체라는 점에서 출발해, 참조를 비교하거나 복사하는 것과 내용을 비교하거나 복사하는 것의 차이를 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "String", "배열"]
---

**문자열**은 문자의 나열을 담은 `String` 객체이고, **배열**은 같은 타입의 값을 정해진 개수만큼 담는 객체다. 둘 다 객체이므로 변수에는 내용이 직접 들어가지 않는다. 변수에 들어가는 것은 객체를 가리키는 값, 즉 **참조**다.

그래서 비교와 복사에는 두 가지 뜻이 있다. 참조를 다루는 것과 내용을 다루는 것이다. 이 글은 문자열과 배열에서 둘을 구분하는 방법을 설명한다.

## 참조 비교와 내용 비교

- **`==`**는 두 변수가 **같은 객체**를 가리키는지 비교한다.
- **`equals()`**는 두 객체의 **내용이 같은지** 비교하는 데 쓰는 메서드다. 무엇을 내용으로 볼지는 클래스가 정한다. `String`은 문자를 차례로 비교한다.

## 문자열 비교

```java
String a = "Java";
String b = "Java";
String c = new String("Java");
String part = "Ja";
String d = part + "va";
```

| 비교 | `==` | `equals()` |
|---|---|---|
| `a`와 `b` | `true` | `true` |
| `a`와 `c` | `false` | `true` |
| `a`와 `d` | `false` | `true` |

`a == b`가 참인 것은 **문자열 풀**(string pool) 때문이다. 문자열 풀은 같은 내용의 문자열 리터럴이 객체 하나를 함께 쓰도록 모아 두는 공간이다. 반면 `new String(...)`과 실행 중의 결합은 새 객체를 만든다.

문자열이 풀에서 왔는지는 코드만 보고 알기 어렵다. 문자열의 내용을 비교할 때는 항상 `equals()`를 쓴다.

### 문자열의 불변성

**불변**(immutable) 객체는 만든 뒤에 내용이 바뀌지 않는 객체다. `String`은 불변이므로 문자열을 바꾸는 것처럼 보이는 연산은 모두 새 객체를 돌려준다.

```java
String s = "Java";
String t = s;
s += "21";           // 새 객체를 만들어 s가 가리키게 한다
s.toUpperCase();     // 결과를 저장하지 않았으므로 s는 그대로다
// s는 "Java21", t는 "Java"
```

## 배열의 생성과 기본값

배열은 `new 타입[길이]`로 만든다. 길이는 만든 뒤에 바꿀 수 없으며, 각 칸은 기본값으로 채워진다.

| 배열 | 기본값 |
|---|---|
| `new int[3]` | `[0, 0, 0]` |
| `new boolean[2]` | `[false, false]` |
| `new String[2]` | `[null, null]` |

`new String[2]`는 배열 객체 하나를 만들 뿐 `String` 객체를 만들지 않는다. **`null`**은 아무 객체도 가리키지 않는다는 뜻이다. 다음 두 오류는 원인이 다르다.

- 없는 칸에 접근하면 `ArrayIndexOutOfBoundsException`이 발생한다. 길이가 5인 배열의 인덱스는 0부터 4까지다.
- 있는 칸이지만 값이 `null`인데 메서드를 부르면 `NullPointerException`이 발생한다.

## 배열 비교

배열의 `equals()`는 내용을 비교하지 않는다. `==`와 똑같이 같은 객체인지만 본다. 내용은 `Arrays.equals()`로 비교하고, 출력은 `Arrays.toString()`으로 한다.

```java
int[] x = {1, 2, 3};
int[] y = {1, 2, 3};

x == y                 // false
x.equals(y)            // false
Arrays.equals(x, y)    // true
Arrays.toString(x)     // "[1, 2, 3]"
```

## 배열 복사

배열 변수를 대입하면 참조가 복사된다. 배열은 여전히 하나이므로 한쪽에서 바꾼 값이 다른 쪽에서도 보인다. 내용을 복사하려면 배열을 새로 만들어야 한다.

```java
int[] alias = x;            // 참조 복사
int[] copy = x.clone();     // 내용 복사
x[0] = 99;
// alias는 [99, 2, 3], copy는 [1, 2, 3]
```

일부만 복사할 때는 `System.arraycopy(원본, 시작, 대상, 시작, 개수)`를 쓴다. 복사하지 않은 칸은 원래 값을 유지한다.

```java
int[] from = {10, 20, 30, 40, 50};
int[] to = new int[6];
System.arraycopy(from, 1, to, 2, 3);
// to는 [0, 0, 20, 30, 40, 0]
```

객체의 배열을 `clone()`으로 복사하면 각 칸의 참조가 복사된다. 배열은 둘이 되지만 칸이 가리키는 객체는 함께 쓴다. 참조가 공유될 때 일어나는 일은 [참조와 인자 전달](/archive/java/02-objects/references)에서 이어서 다룬다.

<details>
<summary>확인 문제 · 실행 후 a와 b의 내용은?</summary>

```java
int[] a = {3, 1, 2};
int[] b = new int[5];
int[] c = a;
System.arraycopy(a, 0, b, 1, 3);
Arrays.sort(c);
```

`a`는 `[1, 2, 3]`, `b`는 `[0, 3, 1, 2, 0]`이다. `c`와 `a`는 같은 배열이므로 `c`를 정렬하면 `a`도 정렬된 것으로 보인다. `b`는 정렬 전에 내용을 복사한 별개의 배열이라 영향을 받지 않으며, 복사하지 않은 양 끝 칸은 기본값 0이다.

</details>

[예제 코드 내려받기](./code/compare.zip) · 본문의 결과는 JDK 21에서 실행해 확인했다.
