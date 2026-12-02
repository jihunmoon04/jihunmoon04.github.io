---
title: '6.2 키보드와 마우스 입력'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.10–20 · 키의 문자와 물리 코드, 마우스 버튼과 움직임을 서로 다른 콜백으로 처리한다.'
updatedAt: '2026-12-02T15:00:00+09:00'
tags: ["Java","AWT","KeyEvent","MouseEvent"]
---

강의자료 Chapter 6 p.10–20 해설입니다. 이 장의 소스를 한 폴더에 내려받아 JDK 21에서 컴파일한 뒤 `evKbd`, `evTukSuKey`, `TwoListen`을 각각 실행합니다.

## 1. 문자 입력과 특수 키 · p.10–14

키를 누르고 놓으면 해당 기계적 동작에 대응하는 이벤트가 생깁니다. 눌림이 문자 입력으로 해석되면 별도로 `keyTyped`를 받을 수 있습니다. 포커스가 현재 어느 컴포넌트에 있는지를 먼저 확인합니다. 예를 들어 `a`를 입력하면 문자를 읽을 수 있지만, 왼쪽 방향키는 문자를 만드는 키가 없어 `keyPressed`의 가상 키 코드로 판단합니다.

| 질문 | 사용하는 값 |
|---|---|
| 사용자가 어떤 문자를 입력했는가? | `keyTyped`에서 `e.getKeyChar()` |
| 어떤 키가 눌렸는가? | `keyPressed`에서 `e.getKeyCode()`와 `KeyEvent.VK_LEFT` 같은 상수 |
| Shift 등 수정 키가 함께 눌렸는가? | `e.getModifiersEx()`와 `InputEvent.SHIFT_DOWN_MASK` 등 |
| 코드나 수정 키를 화면에 표시하려는가? | `KeyEvent.getKeyText(code)`, `InputEvent.getModifiersExText(mask)` |

p.10의 표에는 특수 동작 키를 판별하는 `isActionKey()`, 디버그용 `paramString()`, 이벤트 값을 지정하는 `setKeyChar`·`setKeyCode`·`setModifiers`도 있습니다. 문자나 방향키를 확인하는 실습은 주로 조회 메서드를 씁니다. `getKeyModifiersText`는 구식 수정 키 표에 대응하며, 확장 마스크를 사람이 읽는 형태로 바꿀 때는 `getModifiersExText`를 사용합니다.

**[`evKbd.java`](./lecture-code/evKbd.java)** — 창에 포커스를 두고 `a`를 입력하면 글자와 해당 `char`의 숫자값을 그립니다. 직접 얻은 화면 그래픽으로 그리므로 창을 가렸다 다시 표시하면 글자가 지워질 수 있습니다.

<details>
<summary>evKbd 핵심 코드</summary>

```java
// 포커스를 받은 프레임의 키 이벤트를 현재 객체로 받는다.
f.addKeyListener(this);
// …
// 입력 문자의 숫자값을 표시한다. 물리 키를 식별하는 getKeyCode 값과는 의미가 다르다.
g.drawString("키코드 : " + (int) e.getKeyChar(), 30,130);
```

</details>

**[`evTukSuKey.java`](./lecture-code/evTukSuKey.java)** — 방향키는 원의 좌표를 갱신하고, Shift와 Ctrl 키의 처리는 그 호출에서 원의 크기를 바꿉니다. End는 종료합니다.

<details>
<summary>evTukSuKey 핵심 코드</summary>

```java
// 방향키나 End 같은 특수 키를 식별하는 값이다.
int keyCode = e.getKeyCode();
// 현재 이벤트에서 함께 눌린 수정 키를 나타내는 비트 마스크다.
int modifiers = e.getModifiersEx();
// …
// 현재 좌표와 이 콜백의 지역 크기로 원을 그린다.
g.fillOval(x, y, l,l);
```

</details>

`evTukSuKey`의 `x`와 `y`는 객체의 필드라 콜백 사이에 남습니다. 크기 `l`은 `keyPressed`가 호출될 때마다 10으로 시작합니다. Shift를 눌렀다가 나중에 방향키를 누르면 두 번째 콜백은 다시 `l = 10`에서 시작합니다. 수정 키를 실제로 조합해서 처리하려면 방향키 이벤트의 마스크를 검사해야 합니다. 강의 방식의 `getGraphics()`로 원을 찍으면 기존 원이 남을 수 있으며, 그 상태를 유지하는 화면은 데이터를 필드에 저장하고 `paint`에서 다시 그립니다.

**확인.** 프레임을 눌러 포커스를 잡고 왼쪽 방향키를 누르면 x가 줄어듭니다. 화면 좌표에서도 왼쪽으로 갈수록 x가 작기 때문입니다.

**암기 요소**

- `addKeyListener(...)` → `keyPressed`·`keyReleased`·`keyTyped`.
- `getKeyChar()`는 문자, `getKeyCode()`는 눌리거나 놓인 키 코드입니다.
- `VK_UP`·`VK_DOWN`·`VK_LEFT`·`VK_RIGHT`·`VK_END`는 특수 키 상수입니다.

## 2. 마우스 버튼·경계와 움직임 · p.15–20

마우스 클릭과 포인터 이동은 다른 종류의 알림입니다. 버튼을 눌렀을 때, 놓았을 때, 클릭으로 판정됐을 때는 각각 별도 콜백입니다. 컴포넌트에 들어오거나 나갈 때도 버튼을 누를 필요가 없습니다. 모션 리스너는 버튼을 누른 상태의 이동과 버튼을 누르지 않은 이동을 구별합니다.

| 관찰할 동작 | 인터페이스와 콜백 |
|---|---|
| 누름, 놓음, 클릭 | `MouseListener.mousePressed`·`mouseReleased`·`mouseClicked` |
| 영역 진입, 이탈 | `MouseListener.mouseEntered`·`mouseExited` |
| 버튼을 누른 채 이동 | `MouseMotionListener.mouseDragged` |
| 버튼을 누르지 않고 이동 | `MouseMotionListener.mouseMoved` |

콜백의 `MouseEvent`에서 `getX()`와 `getY()`로 **이벤트가 들어온 컴포넌트 기준** 좌표를 읽습니다. 인터페이스를 직접 구현하면 사용하지 않는 콜백까지 정의합니다. `MouseAdapter` 또는 `MouseMotionAdapter`를 상속하는 방식에서는 필요한 메서드만 재정의할 수 있습니다.

**[`TwoListen.java`](./lecture-code/TwoListen.java)** — 같은 객체를 마우스 리스너와 모션 리스너로 등록합니다. 빈 영역을 드래그하거나 창에 들어가고 나갈 때 아래 텍스트가 바뀝니다.

<details>
<summary>TwoListen 핵심 코드</summary>

```java
// 이동·드래그 계열 이벤트를 등록한다.
f.addMouseMotionListener(this);
// 클릭·버튼·진입·이탈 계열을 같은 객체에 등록한다.
f.addMouseListener(this);
// …
// 드래그 시 이벤트가 발생한 컴포넌트 기준 좌표를 읽는다.
public void mouseDragged(MouseEvent e) {
```

</details>

**확인.** 창의 빈 부분을 끌 때는 좌표가 표시됩니다. `addMouseMotionListener(this)`를 빼면 진입·이탈은 남지만 드래그 값의 갱신은 빠집니다.

**암기 요소**

- `addMouseListener`는 버튼·클릭·경계, `addMouseMotionListener`는 이동·드래그입니다.
- 드래그는 `mouseDragged(MouseEvent e)`, 좌표는 `e.getX()`·`e.getY()`입니다.
