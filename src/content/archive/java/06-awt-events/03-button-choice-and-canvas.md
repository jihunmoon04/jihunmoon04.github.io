---
title: '6.3 버튼·선택 상태·Canvas'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.21–29 · 버튼의 명령과 선택 상태를 구별하고, Canvas의 상태가 바뀔 때 다시 그린다.'
updatedAt: '2026-12-02T16:00:00+09:00'
tags: ["Java","AWT","Checkbox","Choice","Canvas"]
---

강의자료 Chapter 6 p.21–29 해설입니다. 컴포넌트는 화면에서 보이는 형태뿐 아니라 사용자 동작이 어떤 이벤트를 만들어 내는지에 따라 선택합니다. 강의의 컴포넌트 목록에는 버튼, 체크박스, 선택 목록, 그리기 영역, 텍스트 입력, 목록, 대화상자, 스크롤바, 메뉴와 인쇄까지 들어 있습니다.

## 1. Button과 한 번의 명령 · p.21–22

`Button`은 누를 때마다 명령을 실행하게 하는 컴포넌트입니다. 앞의 `TestButton`에서는 별도의 객체가 처리했고, 이 예제에서는 창을 꾸리는 객체 자신이 `ActionListener`를 구현해 자기 자신을 등록합니다.

**[`ButtonDemo.java`](./lecture-code/ButtonDemo.java)** — `TestButton`과 달리 화면을 만드는 객체도 `ActionListener`를 구현합니다. `sample` 버튼을 눌러 명령 문자열 출력을 확인합니다.

<details>
<summary>ButtonDemo 핵심 코드</summary>

```java
// 이 화면을 구성하는 객체 자신이 콜백을 받는다.
b.addActionListener(this);
// …
// 버튼 레이블에 해당하는 명령 문자열을 읽는다.
System.out.println("Button's action command is: " + e.getActionCommand());
```

</details>

**확인.** 등록문의 `this`는 창이나 버튼 객체를 의미하지 않습니다. 생성자 코드를 실행하는 현재 `ButtonDemo` 객체이며, 그 객체의 콜백에서 문자열을 읽습니다.

**암기 요소**

- `new Button(label)` → `addActionListener(this)` → `actionPerformed(ActionEvent e)`.
- `getActionCommand()`로 어떤 명령인지 확인합니다.

## 2. Checkbox와 CheckboxGroup · p.23–26

`Checkbox`는 켜짐과 꺼짐이 유지되는 컴포넌트입니다. 같은 창에 독립 체크박스를 여러 개 넣으면 여러 항목을 켤 수 있습니다. 선택지를 한 묶음으로 만들어 한 항목만 유지하려면 여러 체크박스에 같은 `CheckboxGroup`을 넘깁니다.

```java
Checkbox single = new Checkbox("One", true);      // 독립적으로 켜짐
CheckboxGroup group = new CheckboxGroup();
Checkbox first = new Checkbox("First", group, true); // 한 그룹에서 이 항목을 초기 선택
Checkbox second = new Checkbox("Second", group, false);
```

현재 선택 여부는 `getState()`, 이번 이벤트의 전환은 `e.getStateChange()`로 읽습니다. 이벤트의 항목 값은 `e.getItem()`으로 얻습니다.

**[`CheckboxDemo.java`](./lecture-code/CheckboxDemo.java)** — `One`만 처음에 켜져 있고 `Two`, `Three`는 꺼져 있습니다. 여러 개를 켜고 끄며 상태 변화 메시지를 비교하세요.

<details>
<summary>CheckboxDemo 핵심 코드</summary>

```java
// 그룹 없이 만든 독립 체크박스이며 초기 상태는 켜짐이다.
Checkbox one = new Checkbox("One", true);
// …
// 선택과 선택 해제 두 경우를 구별한다.
if (e.getStateChange() == ItemEvent.SELECTED) {
```

</details>

**[`CheckboxGroupDemo.java`](./lecture-code/CheckboxGroupDemo.java)** — 세 체크박스가 하나의 `CheckboxGroup`을 공유합니다. `One`에서 `Two`로 바꾸면 한 항목만 선택되며, 콘솔에는 선택을 알리는 메시지만 출력합니다.

<details>
<summary>CheckboxGroupDemo 핵심 코드</summary>

```java
// 같은 그룹에 속한 체크박스들을 상호 배타적으로 묶는다.
CheckboxGroup cbg = new CheckboxGroup();
// …
// 이 예제는 SELECTED에 대해서만 출력한다.
if (e.getStateChange() == ItemEvent.SELECTED) System.out.println(e.getItem() + " Selected");
```

</details>

**확인.** 그룹 예제에서 `Two`가 선택된 뒤 `Three`를 누르면 `Two`의 체크 표시가 꺼집니다. 콘솔에 나오는 메시지는 각 예제의 콜백에서 어떤 상태를 출력하도록 작성했는지에 따라 달라집니다.

**암기 요소**

- 독립 체크박스는 `Checkbox(label, state)`, 묶을 때는 `Checkbox(label, group, state)`입니다.
- `addItemListener` → `itemStateChanged(ItemEvent e)` → `SELECTED` 또는 `DESELECTED`.

## 3. Choice와 드롭다운 선택 · p.27

`Choice`는 여러 후보 중 한 항목을 고르는 접히는 목록입니다. `add`로 항목을 추가하고 값을 바꿨을 때 `ItemListener`에서 선택을 처리합니다. 화면을 다시 그리거나 계산할 때는 `getSelectedItem()`이나 `getSelectedIndex()`로 현재 값을 읽을 수도 있습니다.

**[`ChoiceDemo.java`](./lecture-code/ChoiceDemo.java)** — 접히는 목록을 열어 항목을 바꾸면 선택 이벤트를 받습니다. 실행 후 첫 항목에서 다른 항목으로 바꿔 보세요.

<details>
<summary>ChoiceDemo 핵심 코드</summary>

```java
// 선택 항목이 바뀔 때 이 객체가 알림을 받는다.
choice.addItemListener(this);
// …
// 이번에 선택된 항목을 메시지에 넣는다.
if (e.getStateChange() == ItemEvent.SELECTED)System.out.println(e.getItem() + " Selected");
```

</details>

**확인.** `First`에서 `Third`로 바꾸면 선택 이벤트가 처리됩니다. 처음부터 선택된 항목이 화면에 보이는 시점과 사용자가 다른 항목을 고르는 시점은 다릅니다.

**암기 요소**

- `Choice` → `add(item)` → `addItemListener(...)`.
- 변경된 항목은 `e.getItem()`, 현재 선택은 `getSelectedItem()`입니다.

## 4. Canvas의 상태와 다시 그리기 · p.28–29

`Canvas`는 그래픽이나 그림을 그릴 수 있는 영역입니다. 키 입력이 들어올 때 직접 화면에 빨강을 칠하는 대신, 어느 색을 표시할지를 필드에 저장하면 창을 다시 그릴 때도 같은 색이 유지됩니다. 이 예제의 `index`는 0에서 시작합니다.

```java
index++;
if (index == colors.length) index = 0; // 마지막 색 다음에는 첫 색으로 돌아감
repaint();                              // paint가 바뀐 index를 읽도록 요청
```

**[`CanvasDemo.java`](./lecture-code/CanvasDemo.java)** — Canvas에 키 입력 포커스를 두고 문자를 누를 때마다 빨강 → 초록 → 파랑 → 빨강으로 돌아옵니다.

<details>
<summary>CanvasDemo 핵심 코드</summary>

```java
// 문자 입력을 받을 때 상태를 한 칸 옮긴다.
index++;
// …
// 바뀐 index를 다음 paint 호출에서 읽도록 다시 그리기를 요청한다.
repaint();
// …
// 창을 표시한 뒤 Canvas에 키 입력 포커스를 요청한다.
can.requestFocusInWindow();
```

</details>

창이 표시된 뒤 `requestFocusInWindow()`로 키 입력을 요청합니다. 문자를 눌러도 색이 안 바뀌면 그리기 영역을 한 번 누르고 다시 입력합니다. `paint`는 `getSize()`의 너비·높이만큼 채우므로 크기가 달라져도 영역 전체에 색을 적용합니다.

**확인.** 빨강부터 시작해 문자 키를 세 번 입력하면 초록, 파랑, 빨강 순으로 돌아옵니다.

**암기 요소**

- `can.addKeyListener(can)`처럼 Canvas 자신이 리스너가 될 수 있습니다.
- 상태 변경 → `repaint()` → `paint(Graphics g)`에서 상태를 읽어 그리기.
