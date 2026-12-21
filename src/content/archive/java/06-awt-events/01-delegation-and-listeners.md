---
title: '6.1 이벤트 위임과 리스너'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.1–9 · AWT가 발생원에서 등록된 리스너로 이벤트를 전달하는 흐름을 따라간다.'
updatedAt: '2026-12-02T14:00:00+09:00'
tags: ["Java","AWT","이벤트","리스너"]
---

강의자료 Chapter 6 p.1–9 해설입니다. 5장에서 창 닫기 요청을 리스너에 맡긴 방식을 버튼, 키보드, 마우스 등으로 확장합니다. 이 장은 위임 모델에서 시작해 입력 장치, 컴포넌트, 메뉴와 인쇄로 이어집니다.

아래 ZIP에는 이 장의 주석 달린 Java 소스와 실행에 필요한 파일이 들어 있습니다. 한 장씩 다른 폴더에 풉니다. 장마다 이름이 같은 `WindowDestroyer` 클래스가 있습니다.

[Chapter 6 전체 코드 ZIP](./chapter6-lecture-code.zip)

```powershell
javac -encoding UTF-8 *.java
java TestButton
```

콘솔에서 실행한 상태로 창과 콘솔을 나란히 보면 이벤트의 결과를 확인하기 쉽습니다.

## 1. 발생원, 이벤트 객체, 처리 메서드 · p.1–4

**이벤트**는 «버튼을 눌렀다»처럼 이미 일어난 일을 값으로 담은 객체입니다. 이벤트를 만든 버튼이 **발생원**이고, 이름·상태 같은 정보를 이벤트에서 읽을 수 있습니다. **리스너**는 이벤트를 받을 객체이며, 그 객체가 제공하는 **콜백**이 실제 처리 코드입니다.

```text
초기화    Button ── addActionListener(handler) ──→ handler 등록
사용 중   버튼 활성화 ──→ ActionEvent ──→ handler.actionPerformed(event)
```

강의 그림에서는 `Frame` 안의 `Panel`이 `Button`을 담고 있습니다. 창이나 패널에는 각자의 처리 코드를 등록할 수 있고, 버튼의 `ActionEvent`는 그 버튼에 등록된 리스너가 받습니다. 화면에서 어느 객체가 다른 객체를 담는지와 이벤트를 누구에게 연결했는지를 따로 확인하면 흐름을 추적할 수 있습니다. 하나의 발생원에 리스너 여러 개를 등록할 수도 있습니다.

**확인.** AWT에서 제공하는 `getSource()`가 버튼을 알려 준다면, `getActionCommand()`는 그 버튼이 보낸 명령 문자열을 알려 줍니다.

**암기 요소**

- 발생원 → 이벤트 객체 → 등록된 리스너의 콜백.
- `ActionEvent e`에서 `e.getSource()`는 발생원, `e.getActionCommand()`는 명령 문자열입니다.

## 2. 버튼 이벤트를 실제로 연결하기 · p.5–6

리스너의 클래스를 선언했다고 이벤트가 들어오지는 않습니다. 버튼 초기화에서 객체를 등록하고, 사용자가 누른 뒤 AWT가 그 객체의 메서드를 부르는 두 시점을 구별합니다. `ActionListener`는 `EventListener`를 상속하고 `actionPerformed(ActionEvent e)`를 선언합니다.

```java
Button button = new Button("Press Me");
button.addActionListener(new ButtonHandler()); // 등록은 초기화에서 한 번 수행
// 이후 버튼 활성화마다 등록한 객체의 actionPerformed가 호출됩니다.
```

**[`TestButton.java`](./lecture-code/TestButton.java)** — `Press Me` 버튼에 별도의 `ButtonHandler` 객체를 등록하는 가장 작은 예제입니다. 누를 때마다 콘솔에 메시지가 나옵니다.

<details>
<summary>TestButton 핵심 코드</summary>

```java
// 버튼에 처리 객체를 연결한다. 이 줄 자체는 이벤트를 발생시키지 않는다.
b.addActionListener(new ButtonHandler());
```

</details>

**[`ButtonHandler.java`](./lecture-code/ButtonHandler.java)** — `TestButton`이 넘긴 이벤트의 명령 문자열을 읽습니다. 이 보조 클래스는 `TestButton`과 함께 컴파일합니다.

<details>
<summary>ButtonHandler 핵심 코드</summary>

```java
// 버튼이 활성화될 때 AWT가 이 진입점을 호출한다.
public void actionPerformed(ActionEvent e) {
// …
// 이 예제에서는 명령을 따로 지정하지 않아 버튼 레이블을 받는다.
System.out.println("Button's label is :" + e.getActionCommand());
```

</details>

**[`WindowDestroyer.java`](./lecture-code/WindowDestroyer.java)** — 이 장의 창에서 공통으로 쓰는 보조 클래스입니다. 각 예제는 이 객체를 자신의 `Frame`에 등록합니다.

<details>
<summary>WindowDestroyer 핵심 코드</summary>

```java
// 등록한 창을 닫으려 할 때만 이 콜백에 들어온다.
@Override     public void windowClosing(WindowEvent e) {
// 이 실습 전체를 종료한다.
System.exit(0);
```

</details>

`ActionEvent.getModifiers()`는 그 동작의 수정 키 정보를 읽는 강의 API입니다. `KeyEvent`에서 사용하는 `getModifiersEx()`와 호출할 타입을 구별합니다. 버튼의 명령은 보통 기본 레이블이며, `setActionCommand`로 별도 문자열을 지정할 수 있습니다.

**확인.** 버튼 등록문을 지우고 다시 실행하면 창과 버튼은 여전히 보이지만, 눌렀을 때 `ButtonHandler`의 출력이 나오지 않습니다.

**암기 요소**

- `addActionListener(listener)` → `public void actionPerformed(ActionEvent e)`.
- 등록은 연결, 호출은 이벤트가 발생한 뒤입니다.

## 3. 이벤트 타입과 리스너 인터페이스 · p.7–9

p.7의 계층에서 `KeyEvent`와 `MouseEvent`는 `InputEvent` 아래에 있습니다. `InputEvent`, `FocusEvent`, `ContainerEvent`, `WindowEvent`는 `ComponentEvent` 계열입니다. `ActionEvent`, `ItemEvent`, `AdjustmentEvent`, `TextEvent`는 각각 의미가 다른 이벤트입니다. 목적에 따라 수신할 인터페이스와 등록 메서드를 고릅니다.

| 범주 | 리스너 | 받는 콜백 |
|---|---|---|
| 명령·항목·스크롤 조정 | `ActionListener`, `ItemListener`, `AdjustmentListener` | `actionPerformed`, `itemStateChanged`, `adjustmentValueChanged` |
| 키보드·포커스 | `KeyListener`, `FocusListener` | `keyPressed`·`keyReleased`·`keyTyped`, `focusGained`·`focusLost` |
| 마우스 버튼·경계 | `MouseListener` | `mousePressed`·`mouseReleased`·`mouseClicked`·`mouseEntered`·`mouseExited` |
| 마우스 움직임 | `MouseMotionListener` | `mouseMoved`·`mouseDragged` |
| 창 | `WindowListener` | `windowOpened`·`windowClosing`·`windowClosed`·`windowIconified`·`windowDeiconified`·`windowActivated`·`windowDeactivated` |
| 컴포넌트·컨테이너 | `ComponentListener`, `ContainerListener` | `componentMoved`·`componentResized`·`componentShown`·`componentHidden`, `componentAdded`·`componentRemoved` |
| 문자 값 | `TextListener` | `textValueChanged` |

등록은 보통 `addKeyListener`처럼 `add`에 인터페이스 이름을 붙인 형태입니다. `WindowAdapter`처럼 빈 메서드를 제공하는 어댑터를 상속하면 필요한 콜백만 재정의할 수 있습니다.

**확인.** 마우스로 원을 끌어 옮기려면 `MouseMotionListener`의 `mouseDragged`, 창을 닫기 직전을 처리하려면 `WindowListener`의 `windowClosing`을 사용합니다.

**암기 요소**

- 버튼 명령은 `ActionEvent`, 선택 상태는 `ItemEvent`, 입력 값 변화는 `TextEvent`입니다.
- `WindowAdapter`와 `addWindowListener(...)`의 역할을 각각 기억합니다.
