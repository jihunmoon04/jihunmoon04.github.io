---
title: "AWT 이벤트와 리스너: 버튼과 키 입력 처리"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 03"
summary: "이벤트, 발생원, 리스너를 정의하고, 리스너를 등록한 뒤 처리 메서드가 호출되기까지의 과정을 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "AWT", "이벤트"]
---

**이벤트**(event)는 버튼 클릭이나 키 입력처럼 프로그램이 반응해야 할 사건이다. **리스너**(listener)는 이벤트가 일어났을 때 실행할 메서드를 가진 객체다.

AWT에서는 버튼이 클릭을 직접 처리하지 않고, 미리 등록된 리스너에 처리를 맡긴다. 이를 **위임 이벤트 모델**(delegation event model)이라고 한다. 이 글은 리스너를 등록하고 호출받는 과정을 설명한다.

## 이벤트 처리에 참여하는 객체

| 역할 | 하는 일 | 버튼 클릭의 예 |
|---|---|---|
| 발생원(source) | 이벤트가 일어나는 컴포넌트 | `Button` |
| 이벤트 객체 | 무슨 일이 일어났는지 담는다 | `ActionEvent` |
| 리스너 | 이벤트를 받아 처리한다 | `ActionListener`를 구현한 객체 |

`ActionListener`는 `actionPerformed(ActionEvent e)` 메서드 하나를 가진 인터페이스다. 리스너가 되려는 클래스는 이 인터페이스를 구현한다.

## 리스너의 등록과 호출

**등록**은 발생원에 리스너를 알려 주는 것이다. 이벤트 종류에 맞는 `add…Listener()` 메서드를 쓴다.

```java
public class EventDemo extends Frame implements ActionListener {
    final Button plus = new Button("+1");
    final Button reset = new Button("초기화");
    final Label label = new Label("0", Label.CENTER);
    private int count = 0;

    public EventDemo() {
        // … 버튼과 라벨 배치
        plus.addActionListener(this);     // 등록
        reset.addActionListener(this);
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        if (e.getSource() == plus) change(1);
        else change(-count);
    }

    private void change(int amount) {
        count += amount;
        label.setText(String.valueOf(count));
    }
}
```

버튼을 누르면 다음 순서로 진행된다.

1. AWT가 클릭을 감지해 `ActionEvent` 객체를 만든다.
2. 그 버튼에 등록된 리스너의 `actionPerformed(e)`를 호출한다.
3. 메서드가 끝나면 다음 이벤트를 처리한다.

등록하는 순간에는 아무 일도 일어나지 않는다. `actionPerformed()`를 작성했더라도 등록하지 않으면 호출되지 않는다. 또한 `actionPerformed()`는 [이벤트 처리 스레드](/archive/java/04-threads/start-and-run)에서 실행되므로, 여기서 오래 걸리는 작업을 하면 다른 버튼이 반응하지 않는다.

## 이벤트 객체에서 정보 얻기

리스너 하나를 여러 컴포넌트에 등록하면 어디서 온 이벤트인지 구분해야 한다.

| 메서드 | 돌려주는 값 |
|---|---|
| `e.getSource()` | 이벤트가 일어난 객체 |
| `e.getActionCommand()` | 버튼의 동작 이름. 따로 정하지 않으면 버튼의 글자 |

객체끼리 비교할 때는 `e.getSource() == plus`, 이름으로 비교할 때는 `"+1".equals(e.getActionCommand())`처럼 쓴다.

## 이벤트의 종류와 리스너

| 반응할 사건 | 리스너 | 주요 메서드 |
|---|---|---|
| 버튼 동작 | `ActionListener` | `actionPerformed` |
| 키 입력 | `KeyListener` | `keyPressed`, `keyReleased`, `keyTyped` |
| 마우스 클릭, 진입과 이탈 | `MouseListener` | `mousePressed`, `mouseClicked`, `mouseEntered` |
| 마우스 이동과 드래그 | `MouseMotionListener` | `mouseMoved`, `mouseDragged` |
| 창 닫기 등 | `WindowListener` | `windowClosing` |

등록 메서드의 이름은 모두 `add` + 리스너 이름이다. 창 닫기라면 `addWindowListener()`다.

## 어댑터

**어댑터**(adapter)는 리스너 인터페이스의 모든 메서드를 빈 본문으로 구현해 둔 클래스다. `WindowListener`에는 메서드가 일곱 개 있어 직접 구현하면 쓰지 않는 메서드도 모두 적어야 한다. `WindowAdapter`를 상속하면 필요한 메서드만 재정의하면 된다.

```java
addWindowListener(new WindowAdapter() {
    @Override
    public void windowClosing(WindowEvent e) {
        dispose();     // 이 창을 닫는다
    }
});
```

이렇게 이름 없이 클래스를 정의하면서 객체를 만드는 문법을 **익명 클래스**라고 한다. 창 하나에서만 쓰는 리스너에 알맞다.

메서드 이름을 `windowclosing`처럼 잘못 적으면 재정의가 아니라 새 메서드가 되어 호출되지 않는다. `@Override`를 붙이면 컴파일러가 오류로 알려 준다.

## 키 입력

키를 한 번 눌렀다 떼면 이벤트가 여러 개 생긴다. `Button`에 `KeyListener`를 등록하고 `A` 키와 위쪽 방향키를 각각 눌러 기록한 결과다.

| 누른 키 | 호출된 메서드 |
|---|---|
| `A` | `keyPressed` → `keyTyped` → `keyReleased` |
| 위쪽 방향키 | `keyPressed` → `keyReleased` |

- **`keyPressed`**는 키를 눌렀을 때 호출된다. `e.getKeyCode()`로 어떤 키인지 확인한다.
- **`keyTyped`**는 문자가 입력되었을 때 호출된다. `e.getKeyChar()`로 문자를 읽는다.

방향키는 문자를 만들지 않으므로 `keyTyped`가 호출되지 않는다. 방향키로 무언가를 움직이려면 `keyPressed`를 써야 한다.

```java
@Override
public void keyPressed(KeyEvent e) {
    if (e.getKeyCode() == KeyEvent.VK_UP) change(1);
    if (e.getKeyCode() == KeyEvent.VK_DOWN) change(-1);
}
```

키 이벤트는 **키보드 포커스**를 가진 컴포넌트에 전달된다. 포커스는 키 입력을 받을 컴포넌트를 가리키는 상태다. 키가 반응하지 않으면 리스너를 등록한 컴포넌트에 포커스가 있는지 확인한다.

<details>
<summary>확인 문제 · 드래그한 위치를 표시하려고 addMouseListener(this)만 등록했다. 동작할까?</summary>

동작하지 않는다. 드래그는 `MouseMotionListener`의 `mouseDragged()`가 처리하므로 `addMouseMotionListener()`로 등록해야 한다. 한 객체가 두 인터페이스를 모두 구현했더라도 등록은 이벤트 종류마다 따로 한다.

</details>

[예제 코드 내려받기](./code/events.zip) · `+1` 버튼을 한 번 눌러 포커스를 준 뒤 위아래 방향키로도 숫자를 바꿀 수 있다. JDK 21에서 실행해 확인했다.
