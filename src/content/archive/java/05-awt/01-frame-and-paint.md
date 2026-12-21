---
title: '5.1 AWT 창을 만들고 그리기'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'Frame을 생성하고 Graphics로 그린 뒤, WindowAdapter로 창 닫기 요청을 처리한다.'
updatedAt: '2026-12-04T10:00:00+09:00'
tags: ['Java', 'AWT', 'Frame', 'Graphics']
---

강의자료 `Chapter 5 · Windows Programming` p.1–7 해설입니다. 이 장의 전반부는 AWT 창과 그래픽 출력을 다루고, 후반부는 `Panel`과 레이아웃으로 창 안의 구성 요소를 배치합니다. 여기서는 창을 하나 만들고, 사각형이 그려지는 시점과 창을 닫는 시점을 따라갑니다.

[FramePaintDemo.java 다운로드](./examples/FramePaintDemo.java) · [코드 보기](./examples/FramePaintDemo.java)

네 기사에 있는 예제는 JDK 21과 화면을 표시할 수 있는 데스크톱에서 실행합니다. 파일을 내려받은 폴더에서 아래 명령을 실행하면 창이 열립니다. 이 예제에서는 창을 닫으면 프로그램이 종료됩니다.

```powershell
javac -encoding UTF-8 FramePaintDemo.java
java FramePaintDemo
```


아래 ZIP에는 이 장의 주석 달린 Java 소스와 실행에 필요한 파일이 들어 있습니다. 한 장씩 다른 폴더에 풉니다. 장마다 이름이 같은 `WindowDestroyer` 클래스가 있습니다.

[Chapter 5 전체 코드 ZIP](./chapter5-lecture-code.zip)

```powershell
javac -encoding UTF-8 *.java
java grPrgYeJe
```

## 1. AWT와 Frame · p.1–3

AWT(Abstract Window Toolkit)는 창·버튼 같은 GUI 구성 요소와 그래픽 기능을 제공하는 Java 도구 모음입니다. `java.awt.Frame`은 제목 표시줄과 테두리가 붙는 최상위 창입니다. 강의의 `NotHellowWorld1` 예제는 창 객체를 만든 다음 크기와 표시 여부를 설정합니다.

```java
// 제목 표시줄이 있는 최상위 창 객체를 생성한다.
Frame window = new Frame("Example window");
// 창의 너비(300px)와 높이(200px)를 정한다. 아직 화면에는 보이지 않는다.
window.setSize(300, 200);
// 크기가 정해진 창을 실제 화면에 표시한다.
window.setVisible(true);
```

`new Frame(...)`이 끝나면 프로그램에 창 객체가 생깁니다. 다음 줄에서 전체 창의 너비 300, 높이 200을 지정합니다. 이 크기에 제목 표시줄과 테두리가 포함될 수 있습니다. 마지막 줄에서 창이 화면에 나타납니다. `setVisible(false)`를 호출하면 창을 숨길 수 있고, 같은 객체에 다시 `setVisible(true)`를 호출하면 표시됩니다. 강의의 첫 예제에는 닫기 동작을 맡은 코드가 아직 없으므로 창을 닫는 처리는 3절에서 추가합니다.

**[`NotHellowWorld1.java`](./lecture-code/NotHellowWorld1.java)** — 빈 `Frame`을 만들고 크기를 정한 뒤 화면에 표시합니다. 닫기 리스너는 아직 없으므로 실행은 콘솔의 `Ctrl+C`로 끝낼 수 있습니다.

<details>
<summary>NotHellowWorld1 핵심 코드</summary>

```java
// 제목 표시줄이 "ex window"인 빈 최상위 창 객체를 생성한다.
Frame f = new Frame("ex window");
// 너비와 높이를 정한다. 이 단계에서는 창이 화면에 표시되지 않는다.
f.setSize(300, 200);
// 크기를 지정한 창을 화면에 표시한다. (닫기 리스너가 없어 콘솔에서 Ctrl+C로 종료한다.)
f.setVisible(true);
```

</details>

**확인.** `setSize(300, 200)`까지 호출하고 기다리면 창이 보일까요? 창의 크기만 정해진 상태이므로, 화면에 보이게 하려면 `setVisible(true)`를 호출해야 합니다.

**암기 요소**

- `new Frame(String title)` → `setSize(int width, int height)` → `setVisible(boolean visible)`.
- `setSize`는 너비, 높이 순서입니다. `setVisible(true)`는 표시하고 `false`는 숨깁니다.

## 2. Frame 상속과 paint·repaint · p.4–5, 7

창을 그리는 동작을 정의하려면 `Frame`을 상속한 클래스에서 `paint`를 재정의할 수 있습니다. 생성자의 `super(title)`은 부모인 `Frame`의 생성자에 창 제목을 전달합니다. AWT는 창을 처음 표시하거나 크기가 바뀌어 다시 그려야 할 때 `paint(Graphics g)`를 호출할 수 있습니다. 여기서 `g`는 현재 색, 글꼴, 그릴 수 있는 영역 등의 상태와 그리기 메서드를 제공하는 그래픽 문맥입니다.

```java
// Frame을 상속해 직접 그림을 그리는 사용자 정의 창 클래스
class DrawingFrame extends Frame {
    DrawingFrame(String title) {
        // 부모 클래스(Frame)의 생성자에 창 제목을 넘긴다.
        super(title);
    }

    // 창이 처음 보이거나 크기가 바뀔 때 AWT가 자동으로 호출한다.
    @Override
    public void paint(Graphics graphics) {
        // 부모의 기본 그리기 동작을 먼저 수행한다.
        super.paint(graphics);
        // 왼쪽 위 (50, 70)에서 너비 160, 높이 100인 사각형 윤곽을 그린다.
        graphics.drawRect(50, 70, 160, 100);
    }
}
```

`new DrawingFrame("Drawing")`으로 이 객체를 만들고 앞 절의 크기 설정과 표시를 적용하면, AWT가 재정의한 메서드를 호출합니다. `super.paint(graphics)`는 부모의 그리기 동작을 호출하는 줄이고, 사각형은 그다음 줄에서 그립니다.

강의의 `grPrgYeJe`는 `paint` 안에서 `i`가 증가할 때 사각형의 왼쪽 위를 오른쪽 아래로 20씩 옮기고 크기를 40씩 줄입니다.

| 반복 | 왼쪽 위 `(x, y)` | `(width, height)` | 오른쪽 아래 |
|---|---|---|---|
| `i = 0` | `(10, 10)` | `(450, 250)` | `(460, 260)` |
| `i = 1` | `(30, 30)` | `(410, 210)` | `(440, 240)` |
| `i = 6` | `(130, 130)` | `(210, 10)` | `(340, 140)` |
| `i = 7` | `(150, 150)` | `(170, -30)` | 높이가 음수라 그려지지 않음 |

두 가장자리가 각각 20씩 안쪽으로 들어가기 때문에 너비와 높이가 40씩 줄어듭니다. 실습 파일은 창 장식을 피하려고 같은 그림을 `Canvas`라는 그리기 영역에 배치합니다. `Frame` 예제와 마찬가지로 AWT가 호출해 주는 `paint` 안에 도형을 그립니다. `Canvas`의 코드는 앞의 일곱 사각형을 그립니다.

`repaint()`는 다시 그리기를 예약합니다. 앱의 상태가 바뀌면 값을 먼저 바꾸고 `repaint()`를 요청하며, 다음 그리기에서 새 값을 읽습니다. 요청 직후에 `paint`가 이미 실행되었다고 가정하면 실행 순서를 잘못 추적하게 됩니다. 슬라이드에 나오는 `show()`는 창 표시의 옛 표기이며 이 기사에서는 `setVisible(true)`를 사용합니다.

**[`grPrgYeJe.java`](./lecture-code/grPrgYeJe.java)** — `Frame.paint`의 반복문이 사각형마다 시작점을 20씩 안으로 옮기고 두 방향 크기를 40씩 줄입니다. `i = 7`부터는 높이가 음수입니다.

<details>
<summary>grPrgYeJe 핵심 코드</summary>

```java
// 왼쪽 위를 오른쪽 아래로 20씩 옮기고 너비와 높이를 40씩 줄인다.
for (int i=0 ; i<30 ; i++) g.drawRect(10+i*20,10+i*20 ,450-i*40,250-i*40);
// …
// 닫기 동작을 처리할 객체를 이 프레임에 등록한다.
frm.addWindowListener(listener);
```

</details>

**확인.** 창을 띄운 뒤 가로 또는 세로 크기를 바꿔 보세요. 다시 그려져도 각 사각형의 좌표와 크기를 같은 식으로 계산합니다. 창이 작아지면 그리기 영역 밖으로 나간 부분이 잘립니다.

**암기 요소**

- `extends Frame`과 `super(title)`로 창의 기능을 상속하고 제목을 전달합니다.
- `public void paint(Graphics g)`는 그리기 콜백입니다. `repaint()`는 다시 그리기를 요청합니다.
- `g.drawRect(x, y, width, height)`는 왼쪽 위 좌표와 두 방향의 크기를 받습니다.

## 3. 창 닫기 이벤트와 WindowAdapter · p.4–7

창의 닫기 버튼을 누르면 AWT가 창을 닫으려는 요청을 이벤트로 전달합니다. 콜백은 요청을 받았을 때 AWT가 대신 호출해 주는 메서드입니다. `WindowAdapter`는 창 관련 콜백에 빈 기본 구현을 제공하므로 강의의 `WindowDestroyer`는 닫기에 필요한 메서드만 재정의합니다.

```java
// WindowAdapter를 상속하면 WindowListener의 7개 메서드 중 windowClosing()만 재정의하면 된다.
class WindowDestroyer extends WindowAdapter {
    // 닫기 버튼 클릭 등 창 종료 요청이 오면 AWT가 호출한다.
    @Override
    public void windowClosing(WindowEvent event) {
        // 프로그램 전체(JVM)를 즉시 종료한다.
        System.exit(0);
    }
}

// Frame을 초기화하는 코드 안에서 닫기 리스너 객체를 등록한다.
window.addWindowListener(new WindowDestroyer());
```

리스너 객체를 생성하면 콜백이 준비됩니다. 등록문은 그 객체를 특정 창과 연결합니다. 이후 닫기 버튼을 누르면 AWT가 등록된 객체의 `windowClosing`에 이벤트를 전달하고, 강의 예제는 `System.exit(0)`으로 Java 프로그램을 종료합니다. 실습 파일은 닫기 콜백에서 `dispose()`로 해당 창의 화면 자원을 해제합니다. 여러 창을 관리할 때는 어느 창을 닫을지와 프로그램 전체를 종료할지를 각각 정할 수 있습니다.

실습 파일의 `EventQueue.invokeLater`는 창 생성과 표시를 AWT 이벤트 처리 스레드에 맡깁니다. 창 생성과 그리기 요청의 관계를 익힌 뒤, 6장에서 리스너 등록과 콜백 호출의 공통 구조를 이어서 살펴봅니다.

**[`WindowDestroyer.java`](./lecture-code/WindowDestroyer.java)** — 그리기 예제들이 공통으로 사용하는 보조 클래스입니다. 직접 실행할 `main`은 없고, 창에 등록된 뒤 `windowClosing`이 호출됩니다.

<details>
<summary>WindowDestroyer 핵심 코드</summary>

```java
// WindowAdapter를 상속해 필요한 windowClosing()만 재정의한다.
public class WindowDestroyer extends WindowAdapter {
    // 닫기 요청을 받았을 때 AWT가 이 메서드를 호출한다.
    @Override
    public void windowClosing(WindowEvent e) {
        // 강의 예제에서 사용하는 종료 정책이다. 열린 창과 관계없이 JVM을 종료한다.
        System.exit(0);
    }
}
```

</details>

**확인.** `addWindowListener(...)` 한 줄을 지우면 작성한 닫기 콜백이 호출될까요? 그 창에 리스너가 연결되어 있지 않으므로 작성한 종료 동작이 실행되지 않습니다.

**암기 요소**

- `java.awt.event.WindowAdapter`를 상속하고 `public void windowClosing(WindowEvent e)`를 재정의합니다.
- `addWindowListener(...)`에는 `Window` 뒤에 `s`가 들어가지 않습니다.
- 리스너 생성 → 창에 등록 → 닫기 요청 → AWT가 콜백 호출 → 종료 처리 순서입니다.
