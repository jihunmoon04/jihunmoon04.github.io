---
title: '5.4 Panel과 레이아웃으로 창 구성하기'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'AWT 컴포넌트 계층을 읽고 Flow·Border·Grid·Card 레이아웃으로 버튼과 패널을 배치한다.'
updatedAt: 2026-12-04
tags: ['Java', 'AWT', 'Panel', 'Layout']
---

강의자료 `Chapter 5 · Windows Programming` p.27–42 해설입니다. 앞에서 사용한 `Frame`과 `Canvas`를 AWT 계층에서 찾고, 구성 요소를 담는 컨테이너가 어떤 규칙으로 그 위치와 크기를 정하는지 살펴봅니다.

[LayoutDemo.java 다운로드](./examples/LayoutDemo.java) · [코드 보기](./examples/LayoutDemo.java)

```powershell
javac -encoding UTF-8 LayoutDemo.java
java LayoutDemo panel
java LayoutDemo flow
java LayoutDemo border
java LayoutDemo grid
java LayoutDemo card
java LayoutDemo nested
```

각 명령은 다른 배치의 창을 엽니다. 한 명령으로 연 창을 닫은 뒤 다음 명령을 실행하세요.

## 1. AWT 계층과 Panel · p.27–30

`Component`는 버튼이나 레이블처럼 화면에 표시되는 AWT 구성 요소의 상위 타입입니다. `Container`는 다른 구성 요소를 담을 수 있는 `Component`입니다. `Panel`은 창 속의 영역을 구성하는 컨테이너입니다. `Frame`은 `Window` 계열의 최상위 창으로 자체 제목 표시줄과 테두리가 있습니다.

```text
Object
├─ Component
│  ├─ Button, Canvas, Checkbox, Choice, Label, List, Scrollbar
│  ├─ TextComponent → TextArea, TextField
│  └─ Container
│     ├─ Panel → Applet
│     ├─ ScrollPane
│     └─ Window
│        ├─ Frame
│        └─ Dialog → FileDialog
└─ MenuComponent
   ├─ MenuBar
   └─ MenuItem → Menu → PopupMenu
```

`Window`를 상속하는 것은 `Frame`과 `Dialog`이고, `FileDialog`는 `Dialog` 아래에 있습니다. `Applet`은 예전 브라우저 환경에서 사용된 타입으로 강의 계층도에 등장합니다. 메뉴는 `MenuComponent` 계열입니다. p.28에 함께 나온 타입들은 아래처럼 역할을 나눠 읽을 수 있습니다.

| 역할 | 강의자료에 나오는 타입 |
|---|---|
| 그리기와 이미지 | `Graphics`, `Color`, `Image`, `Toolkit` |
| 글꼴과 글자 크기 정보 | `Font`, `FontMetrics` |
| 좌표와 영역 | `Point`, `Dimension`, `Rectangle`, `Polygon`, `Insets` |
| 배치 규칙과 제약 | `FlowLayout`, `BorderLayout`, `GridLayout`, `CardLayout`, `GridBagLayout`, `GridBagConstraints` |
| 이벤트 및 선택 묶음 | `Event`, `CheckboxGroup` |

`FrameWithPanel`은 파란 프레임에 노란 패널을 추가합니다. `frame.setLayout(null)`로 프레임의 기본 배치 관리자를 끈 뒤, 패널에 `setSize(100, 100)`을 호출합니다. 배치 관리자를 끄면 자식의 위치와 크기를 개발자가 정합니다. 실습의 `panel` 모드는 창 장식에 가려지지 않도록 프레임이 표시된 뒤 안쪽 원점에 `setBounds(x, y, 100, 100)`으로 패널을 배치합니다. 패널 안에 버튼을 추가하면 프레임에는 패널이, 패널에는 버튼이 자식으로 들어갑니다.

**[`FrameWithPanel.java`](./lecture-code/FrameWithPanel.java)** — 기본 레이아웃을 끈 파란 프레임에 크기를 준 노란 패널을 추가합니다. 기사에 있는 종합 실습은 장식 여백을 고려한 시작점도 지정합니다.

<details>
<summary>FrameWithPanel 핵심 코드</summary>

```java
// 프레임의 기본 배치를 끄고 자식의 위치와 크기를 직접 관리한다.
fr.setLayout(null);
// …
// 패널의 크기를 정한다. 이 호출만으로 패널이 창에 붙지는 않는다.
pan.setSize(100,100);
```

</details>

**확인.** `new Panel()`로 만든 패널을 어느 창에도 추가하지 않으면 보일까요? 패널 객체는 있지만 표시되는 컨테이너의 자식이 아니므로 화면에서는 보이지 않습니다.

**암기 요소**

- `Component → Container → Panel`과 `Component → Container → Window → Frame`.
- `panel.add(button)`으로 패널에 버튼을 담고 `frame.add(panel)`로 창에 패널을 담습니다.
- `setLayout(null)`이면 자식의 위치와 크기를 직접 지정합니다.

## 2. FlowLayout과 pack · p.31–34

배치 관리자는 **자신이 붙은 컨테이너의 직계 자식**을 배치합니다. `Panel`과 강의에 나온 `Applet`의 기본은 `FlowLayout`입니다. `Window`·`Dialog`·`Frame`의 기본은 `BorderLayout`입니다. 강의는 `GridLayout`, `CardLayout`에 더해 `GridBagLayout`도 목록에 소개합니다. `GridBagLayout`은 구성 요소마다 다른 제약을 줄 수 있는 격자형 관리자이며, 이 장에서는 사용 예제를 다루지 않습니다.

`FlowLayout`은 보통 각 구성 요소의 선호 크기를 쓰고 왼쪽부터 추가 순서대로 놓습니다. 현재 줄에 들어가지 않으면 다음 줄로 넘기며 기본으로 각 줄을 가운데 정렬합니다. `new FlowLayout(FlowLayout.LEFT, 10, 5)`를 쓰면 왼쪽 정렬에 가로 10, 세로 5의 간격을 줍니다.

```java
// Frame의 기본 배치(BorderLayout)를 왼쪽부터 차례로 놓는 FlowLayout으로 바꾼다.
frame.setLayout(new FlowLayout());
frame.add(new Button("Press Me"));
frame.add(new Button("Don't Press Me"));
// 추가된 버튼의 선호 크기와 여백에 맞춰 창 크기를 자동 계산한다.
frame.pack();
```

`ExFlowLayout` 예제는 `Frame`의 기본 배치를 바꾸고, 문자열을 레이블로 사용하는 버튼 두 개를 순서대로 추가합니다. `pack()`은 자식의 선호 크기와 여백, 창 장식 등을 고려해 창 크기를 정합니다. `flow` 창에서 너비를 줄여 보면 두 번째 버튼이 다음 줄로 이동합니다.

**[`ExFlowLayout.java`](./lecture-code/ExFlowLayout.java)** — 프레임에 `FlowLayout`을 설치하고 버튼을 두 개 넣어 `pack()`으로 창을 맞춥니다.

<details>
<summary>ExFlowLayout 핵심 코드</summary>

```java
// 프레임 기본값인 BorderLayout을 FlowLayout으로 바꾼다.
f.setLayout(new FlowLayout());
// …
// 버튼의 선호 크기와 여백을 기준으로 창 크기를 계산한다.
f.pack();
```

</details>

**확인.** `setSize(800, 600)` 다음에 `pack()`을 부르면 창 크기는 무엇으로 정해질까요? `pack()`이 자식과 여백을 기준으로 다시 계산합니다.

**암기 요소**

- `Panel` 기본은 `FlowLayout`, `Frame`·`Window`·`Dialog` 기본은 `BorderLayout`입니다.
- `FlowLayout`은 추가 순으로 놓고 줄을 넘기며 기본 정렬은 가운데입니다.
- `pack()`은 자식의 선호 크기 등을 바탕으로 창 크기를 정합니다.

## 3. BorderLayout · p.35–36

`BorderLayout`은 창 안쪽을 다섯 영역으로 나눕니다. 위와 아래가 먼저 가로 폭을 차지합니다. 남은 높이에서 좌우 영역을 두고, `CENTER`는 남은 공간을 채웁니다.

```text
┌─────────────────────────┐
│          NORTH          │
├──────┬───────────┬──────┤
│ WEST │  CENTER   │ EAST │
├──────┴───────────┴──────┤
│          SOUTH          │
└─────────────────────────┘
```

`ExBorderLayout`은 이름이 다른 버튼 다섯 개를 각 영역에 넣습니다. `frame.add(button, BorderLayout.NORTH)`처럼 둘째 인자에 영역을 지정합니다. `new BorderLayout()`은 영역 간격이 0이고, `new BorderLayout(hgap, vgap)`으로 가로·세로 간격을 줄 수 있습니다. p.36 예제의 클래스 선언은 `ExBorderLayout`인데 `main`에는 `ExFlowLayout`을 생성하는 줄이 보입니다. 예제의 의도는 새 창에 `BorderLayout`을 설치한 뒤 다섯 영역을 확인하는 것입니다.

**[`ExBorderLayout.java`](./lecture-code/ExBorderLayout.java)** — `NORTH`, `SOUTH`, `EAST`, `WEST`, `CENTER`에 버튼을 하나씩 넣습니다. 각 버튼이 가로 또는 세로로 늘어나는지 확인하세요.

<details>
<summary>ExBorderLayout 핵심 코드</summary>

```java
// 이 창의 자식을 다섯 영역에 배치한다.
f.setLayout(new BorderLayout());
// …
// 다른 영역이 배치된 뒤 남은 가운데 공간을 채운다.
f.add(bc, BorderLayout.CENTER);
```

</details>

**확인.** `border` 창의 너비를 늘리면 가운데 버튼과 위쪽 버튼은 어떻게 될까요? 위쪽은 전체 가로 폭을, 가운데는 좌우 영역을 뺀 나머지 가로 폭을 채웁니다.

**암기 요소**

- `NORTH`·`SOUTH`·`EAST`·`WEST`·`CENTER`.
- `add(component, BorderLayout.영역)`으로 배치합니다. 생성자의 간격은 `hgap, vgap` 순서입니다.

## 4. GridLayout · p.37–38

`GridLayout`은 공간을 같은 크기의 칸으로 나눕니다. 첫 번째 줄의 왼쪽에서 오른쪽으로 놓고 다음 줄로 넘어갑니다. 강의의 `ExGridLayout`은 `new GridLayout(3, 2)`를 설정하여 3행 2열에 버튼 여섯 개를 추가한 뒤 `pack()`을 호출합니다.

| 행 | 왼쪽 칸 | 오른쪽 칸 |
|---|---|---|
| 1 | B1 | B2 |
| 2 | B3 | B4 |
| 3 | B5 | B6 |

인자 없는 `new GridLayout()`은 한 행에 구성 요소들을 배치합니다. `new GridLayout(rows, cols, hgap, vgap)`은 칸 사이 간격까지 지정합니다. 둘 다 양수인 경우 실질적인 열 수는 지정한 행 수와 자식 수로 정해집니다. 예를 들어 `GridLayout(3, 2)`에 일곱 개를 넣으면 3행은 유지되고 열은 3개가 됩니다.

**[`ExGridLayout.java`](./lecture-code/ExGridLayout.java)** — 3행 2열에 버튼 여섯 개를 추가하고, 추가 순서가 행을 따라가는지 확인합니다.

<details>
<summary>ExGridLayout 핵심 코드</summary>

```java
// 3행을 두고, 여섯 버튼을 배치하면 한 행에 두 개씩 들어간다.
f.setLayout(new GridLayout(3,2));
// …
// 격자의 선호 크기에 맞춰 창 크기를 정한다.
f.pack();
```

</details>

**확인.** `grid` 창의 너비를 바꿨을 때 B1과 B2는 서로 다른 너비를 가질까요? `GridLayout`으로 배치한 칸은 같은 크기를 유지합니다.

**암기 요소**

- `GridLayout(rows, cols)`는 행, 열 순서입니다. 간격까지 쓰면 뒤에 `hgap, vgap`이 붙습니다.
- 왼쪽에서 오른쪽, 위에서 아래 순서이며 칸의 크기는 같습니다.

## 5. CardLayout과 마우스 리스너 · p.39–41

`CardLayout`은 한 컨테이너에 여러 화면을 추가하되 한 번에 하나를 보여줍니다. 각 카드의 이름을 등록하면 이름으로 바로 꺼내거나 다음 카드로 넘길 수 있습니다.

```java
CardLayout cards = new CardLayout();
frame.setLayout(cards);
frame.add(firstPanel, "First");
frame.add(secondPanel, "Second");
cards.show(frame, "First");
// 마우스 콜백 안에서 호출하면 다음 카드가 보입니다.
cards.next(frame);
```

`ExCardLayout`은 노랑·초록·흰색·파랑 패널을 만들어 `First`·`Second`·`Third`·`Fourth`라는 이름을 붙입니다. 예제 클래스가 `MouseListener`를 구현하므로 각 패널에서 `addMouseListener(this)`로 같은 리스너를 등록할 수 있습니다. 먼저 `show(f, "First")`로 첫 카드를 표시합니다. 열린 패널의 빈 곳을 누르면 `mousePressed(MouseEvent e)`에서 `next(f)`가 실행됩니다. 끝 카드에서 다음으로 넘기면 다시 첫 카드가 나옵니다.

직접 `MouseListener`를 구현하면 `mousePressed`와 함께 `mouseReleased`·`mouseClicked`·`mouseEntered`·`mouseExited`도 구현해야 합니다. 강의 예제는 쓰지 않는 콜백에 빈 본문을 둡니다. 실습 파일은 `MouseAdapter`를 사용해 `mousePressed`만 재정의합니다.

**[`ExCardLayout.java`](./lecture-code/ExCardLayout.java)** — 이름을 붙인 네 패널을 넣고 마우스를 누를 때 `next(f)`로 넘깁니다. 이 코드는 `MouseListener` 전체를 구현하는 형태입니다.

<details>
<summary>ExCardLayout 핵심 코드</summary>

```java
// 이 객체를 첫 패널에 등록한다. 나머지 세 패널에도 같은 객체를 등록한다.
p1.addMouseListener(this);
// …
// 이벤트가 발생한 시점에 같은 컨테이너의 다음 카드를 표시한다.
myCard.next(f);
```

</details>

**확인.** `card` 창에서 각 색 배경의 빈 공간을 연달아 눌러 보세요. 세 번째 카드 이후에는 파랑이, 그다음에는 다시 노랑이 나옵니다. 리스너 등록을 빼면 마우스를 눌러도 작성한 전환 코드가 실행되지 않습니다.

**암기 요소**

- `container.add(card, name)` → `cards.show(container, name)` 또는 `cards.next(container)`.
- `addMouseListener(listener)`로 등록하고 `mousePressed(MouseEvent e)`에서 카드를 넘깁니다.

## 6. 레이아웃을 중첩하기 · p.42

여러 단계로 구성된 화면에서는 각 컨테이너가 자신의 자식만 배치합니다. 바깥 프레임이 패널 전체의 위치를 정하고, 프레임 안의 패널은 자기 버튼들의 위치를 정합니다.

```text
Frame (BorderLayout)
├─ WEST    → Button("West")
├─ CENTER  → Button("WorkSpace Region")
└─ NORTH   → Panel (FlowLayout)
              ├─ Button("File")
              └─ Button("Help")
```

`ExComplexLayout`은 프레임의 `WEST`와 `CENTER`에 버튼을 추가합니다. `File`과 `Help`는 새 `Panel`에 추가하고, 패널을 `NORTH`에 붙인 뒤 `pack()`을 호출합니다. `nested` 창에서 위쪽 전체 공간은 패널이 차지하고, 두 버튼은 그 패널 가운데에 나란히 놓입니다.

**[`ExComplexLayout.java`](./lecture-code/ExComplexLayout.java)** — 바깥 프레임이 `NORTH`에 패널을 놓고, 기본 `FlowLayout`이 그 패널 안의 File과 Help를 나란히 놓습니다.

<details>
<summary>ExComplexLayout 핵심 코드</summary>

```java
// 패널은 기본 FlowLayout으로 자기 자식을 배치한다.
Panel p = new Panel();
// …
// 패널 전체의 위치는 바깥 프레임의 BorderLayout이 결정한다.
f.add(p, BorderLayout.NORTH);
```

</details>

**확인.** `frame.add(toolbar, BorderLayout.NORTH)`의 `NORTH`를 `SOUTH`로 바꾸어 실행해 보세요. 패널 전체가 아래로 가고, 패널 내부 버튼들은 가운데 정렬을 유지합니다.

**암기 요소**

- 프레임의 레이아웃은 **패널의 위치**, 패널의 레이아웃은 **패널 안 자식의 위치**를 정합니다.
- 안쪽 구성 요소를 `panel.add(...)`로 추가한 뒤 `frame.add(panel, 영역)`으로 묶습니다.
