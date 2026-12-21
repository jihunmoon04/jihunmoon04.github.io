---
title: '6.4 텍스트 입력과 스크롤 목록'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.30–43 · TextArea와 TextField의 생성자와 문자 처리, List의 선택 동작을 비교한다.'
updatedAt: '2026-12-02T17:00:00+09:00'
tags: ["Java","AWT","TextArea","TextField","List"]
---

강의자료 Chapter 6 p.30–43 해설입니다. 텍스트를 입력하는 컴포넌트와 준비된 항목을 선택하는 컴포넌트를 구별합니다.

## 1. 여러 줄 입력과 TextListener · p.30–34

`TextArea`는 여러 줄의 문자열을 표시하거나 편집하는 `TextComponent`입니다. 생성자의 행·열 값은 화면에 보이는 크기의 기준입니다. 편집을 막아 읽기 전용으로 쓰려면 `setEditable(false)`를 호출합니다.

| p.32 생성자 | 정하는 내용 |
|---|---|
| `TextArea()`, `TextArea(text)` | 빈 입력 영역 또는 초기 문자열 |
| `TextArea(rows, columns)` | 빈 입력 영역과 표시 행·열 |
| `TextArea(text, rows, columns)` | 초기 문자열과 표시 행·열 |
| `TextArea(text, rows, columns, scrollbars)` | 위 값에 스크롤바 표시 정책 추가 |

스크롤바 정책은 `SCROLLBARS_BOTH`·`SCROLLBARS_VERTICAL_ONLY`·`SCROLLBARS_HORIZONTAL_ONLY`·`SCROLLBARS_NONE` 중에서 정합니다.

**[`TextAreaConstructorDemo.java`](./lecture-code/TextAreaConstructorDemo.java)** — 슬라이드 그림의 생성자를 실행할 수 있게 묶은 작은 예제입니다. `Hello` 아래에 줄을 추가해 여러 줄을 입력할 수 있는지 확인합니다.

<details>
<summary>TextAreaConstructorDemo 핵심 코드</summary>

```java
// 초기 문자열, 표시 행 수, 표시 열 수의 순서다.
f.add(new TextArea("Hello", 5, 40));
```

</details>

p.31의 `TextListener`는 **문자열 값의 변경**을 받습니다. `area.addTextListener(listener)`로 등록하며 콜백은 `textValueChanged(TextEvent e)`입니다. 숫자 키를 입력되는 순간에 막는 강의 예제는 **키 입력**이 필요하므로 `KeyAdapter`를 등록합니다.

```java
area.addTextListener(e -> System.out.println(area.getText()));
// 실제 문자 입력을 가로챌 때는 별도의 KeyAdapter를 등록합니다.
```

**[`TextAreaDemo.java`](./lecture-code/TextAreaDemo.java)** — `NameHandler`를 등록한 여러 줄 입력창입니다. 숫자 키 입력을 소비해 기본 입력 동작으로 이어지지 않게 합니다.

<details>
<summary>TextAreaDemo 핵심 코드</summary>

```java
// 키 이벤트를 NameHandler로 보내도록 등록한다.
tf.addKeyListener(new NameHandler());
// …
// 실제 입력된 문자로 한 번 더 판별한다. 붙여넣기는 이 경로를 항상 거치지 않는다.
public void keyTyped(KeyEvent e) {
// 숫자라면 이 키 이벤트를 소비한다.
if (Character.isDigit(e.getKeyChar())) e.consume();
```

</details>

**확인.** 실습 입력란에 `ab12`를 타이핑하면 원래 문자열에 `ab`가 추가됩니다. 예제는 키 이벤트를 소비하는 방식을 보여주므로 붙여넣기까지 검증하는 일반 입력 검증기로 보기는 어렵습니다.

**암기 요소**

- `TextArea(text, rows, columns[, scrollbars])`는 여러 줄입니다.
- 텍스트 값 변화는 `addTextListener` → `textValueChanged`, 키 입력 차단 예제는 `KeyAdapter`와 `e.consume()`입니다.

## 2. 한 줄 입력과 TextField · p.35–38

`TextField`는 한 줄만 편집하는 `TextComponent`입니다. 화면의 초기 글자와 표시 폭을 따로 지정할 수 있습니다. p.35의 네 칸은 기본 빈 칸, 빈 20열, 문자열이 있는 기본 폭, 문자열이 있는 30열을 비교합니다.

| 생성자 | 의미 |
|---|---|
| `TextField()`, `TextField(columns)` | 빈 필드. 두 번째 형태는 표시 열을 지정합니다. |
| `TextField(text)`, `TextField(text, columns)` | 초기 문자열이 있는 필드. 뒤에 열을 추가할 수 있습니다. |

**[`TextFieldConstructorsDemo.java`](./lecture-code/TextFieldConstructorsDemo.java)** — 초기 문자열과 열 크기를 지정하는 네 가지 생성 형태를 한 창에서 비교합니다.

<details>
<summary>TextFieldConstructorsDemo 핵심 코드</summary>

```java
// 초기 문자열과 열 수를 지정하지 않는 형태다.
tf1 = new TextField();
// …
// 초기 문자열과 열 수를 함께 전달한다.
tf4 = new TextField("Hello", 30);
```

</details>

**[`TextFieldDemo.java`](./lecture-code/TextFieldDemo.java)** — 한 줄 입력창에도 `NameHandler`를 등록합니다. `a1b2`를 타이핑해 입력란에 무엇이 남는지 확인하세요.

<details>
<summary>TextFieldDemo 핵심 코드</summary>

```java
// 초기 문자열과 표시 열 수를 지정하는 한 줄 필드를 만든다.
tf = new TextField("Single Line", 30);
// …
// 입력한 문자를 검사하고 숫자에 해당하는 이벤트를 소비한다.
public void keyTyped(KeyEvent e) {
```

</details>

`TextFieldDemo`의 `NameHandler`도 `Character.isDigit(e.getKeyChar())`로 숫자를 판별합니다. `TextAreaDemo`와 핵심 필터는 같고, 입력 영역이 한 줄이라는 점이 다릅니다. 한 줄 입력에서 Enter를 명령으로 사용하려면 `ActionListener`로 처리하고, 텍스트 변경을 관찰하려면 `TextListener`를 사용합니다.

**확인.** Enter를 눌러 줄을 추가하면서 메모하려면 두 컴포넌트 중 `TextArea`를 선택합니다.

**암기 요소**

- `TextField(text, columns)`는 초기 문자열과 표시 열을 받습니다.
- 텍스트 읽기는 `getText()`, 바꾸기는 `setText(...)`입니다.

## 3. java.awt.List와 단일·복수 선택 · p.39–43

AWT `List`는 문자열 항목을 스크롤하며 고르는 GUI 컴포넌트입니다. 한 번에 보이는 줄 수와 전체 항목 수를 따로 관리합니다. 생성자는 `List()`, `List(rows)`, `List(rows, multipleMode)`이며 마지막 값이 `true`면 복수 선택이 가능합니다.

**[`PlanetListDemo.java`](./lecture-code/PlanetListDemo.java)** — 슬라이드 그림의 행성 목록을 옮긴 단일 선택 예제입니다. 보이는 줄 수와 목록에 들어 있는 항목 수가 다를 수 있습니다.

<details>
<summary>PlanetListDemo 핵심 코드</summary>

```java
// 한 번에 보이는 줄 수를 4로 지정하고 다중 선택은 끈다.
List lst = new List(4, false);
```

</details>

p.40은 선택 상태가 바뀔 때 `ItemEvent`가 전달되고, 두 번 누르거나 선택된 항목에서 Enter를 누르는 활성화 동작에는 `ActionEvent`가 전달될 수 있음을 보여줍니다. 복수 선택 화면에서는 선택을 모은 뒤 별도의 확인 버튼으로 작업을 실행할 수도 있습니다.

| p.41–42 메서드 | 역할 |
|---|---|
| `add(item)`, `add(item, index)` | 뒤에 추가하거나 지정한 위치에 넣습니다. 예전 `addItem`은 이 형태로 바꿉니다. |
| `getItem(index)`, `getItems()`, `getItemCount()` | 항목 하나, 전체 항목, 항목 수를 읽습니다. |
| `getSelectedIndex()`·`getSelectedItem()` | 단일 선택에 대응하는 인덱스와 항목입니다. 선택 하나를 얻을 수 없으면 각각 `-1`과 `null`입니다. |
| `getSelectedIndexes()`·`getSelectedItems()` | 복수 선택 결과를 배열로 읽습니다. |
| `getRows()`, `getMinimumSize([rows])`, `getPreferredSize([rows])` | 표시 줄 수와 배치에 필요한 크기를 얻습니다. |
| `addItemListener`, `addActionListener` | 상태 변화와 선택 항목 활성화를 각각 연결합니다. |

**[`ListDemo.java`](./lecture-code/ListDemo.java)** — `Welcome`, `to`, `Sogang`, `University` 목록에서 여러 항목을 고를 수 있습니다. 운영체제의 선택 조작을 사용해 보세요.

<details>
<summary>ListDemo 핵심 코드</summary>

```java
// 표시 줄 수는 4이며 true로 복수 선택을 허용한다.
l = new List(4, true);
```

</details>

**확인.** `new List(4, true)`가 항목을 네 개로 제한하는지 확인해 보세요. 이는 네 줄 표시 설정이므로 다섯 번째 항목을 추가해도 스크롤할 수 있습니다.

**암기 요소**

- `List(visibleRows, multipleMode)`의 `true`는 복수 선택입니다.
- 상태 변화는 `ItemEvent`, 항목 활성화는 `ActionEvent`입니다.
- 복수 선택은 `getSelectedIndexes()` 또는 `getSelectedItems()`로 읽습니다.
