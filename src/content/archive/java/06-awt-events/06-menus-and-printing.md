---
title: '6.6 메뉴와 인쇄'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.60–67 · 메뉴의 명령과 체크 상태를 구분하고 AWT의 인쇄 흐름을 따라간다.'
updatedAt: '2026-12-02T19:00:00+09:00'
tags: ["Java","AWT","Menu","PrintJob"]
---

강의자료 Chapter 6 p.60–67 해설입니다. 같은 메뉴 안에서도 한 번 실행하는 명령과 켜짐이 계속 남는 설정을 구분합니다. 마지막에는 컴포넌트의 내용을 인쇄용 그래픽에 그립니다.

## 1. MenuBar, Menu, MenuItem · p.60–62

`MenuBar`는 프레임에 붙는 메뉴 표시줄입니다. 그 안에 `Menu`를 추가하고, 각 메뉴 안에 `MenuItem`과 구분선·하위 메뉴를 넣습니다. 추가 순서가 표시 순서를 정하며, 마지막에 `frame.setMenuBar(bar)`를 호출해야 프레임에 연결됩니다.

```text
Frame → MenuBar → Menu("Edit")
                   ├─ MenuItem("Copy")
                   ├─ 구분선
                   └─ MenuItem("Paste")
```

**[`EditMenuDemo.java`](./lecture-code/EditMenuDemo.java)** — `Edit` 메뉴에 Copy, 구분선, Paste를 표시합니다. 이 파일의 목적은 메뉴의 외형과 계층을 보여주는 것입니다.

<details>
<summary>EditMenuDemo 핵심 코드</summary>

```java
// 프레임에 붙일 메뉴 표시줄을 만든다.
MenuBar mb = new MenuBar();
// …
// Copy와 Paste 사이에 선택할 수 없는 구분선을 넣는다.
editMenu.addSeparator();
```

</details>

**[`MenuDemo.java`](./lecture-code/MenuDemo.java)** — 색깔 메뉴의 명령을 `ActionListener`로 받고 프레임의 배경을 바꿉니다. 모양 메뉴는 항목 구성을 보여줍니다.

<details>
<summary>MenuDemo 핵심 코드</summary>

```java
// 완성한 메뉴 표시줄을 프레임에 연결한다.
f.setMenuBar(jumenu);
// …
// 선택한 명령 문자열에 맞춰 배경색을 고른다.
if      (e.getActionCommand().equals("빨강")) saek = Color.red;
```

</details>

일반 항목을 눌러 명령을 실행하려면 `addActionListener`로 등록합니다. 강의의 `Menu("색깔", true)`에 있는 `true`는 분리 가능한 메뉴를 요청하는 옛 AWT 옵션이며, 실제 지원은 시스템에 따라 달라질 수 있습니다. 목차에 나온 `PopupMenu`는 프레임 표시줄에 고정되지 않고 컴포넌트에 붙여 특정 위치에 표시하는 메뉴입니다. 해당 항목과 `ScrollPane`에는 로컬 강의 프로젝트에서 대응하는 독립 코드가 없습니다.

**확인.** `EditMenuDemo`에서 Copy는 보이지만 동작을 실행하지 않습니다. 해당 항목에 명령을 처리할 리스너를 추가해야 복사 로직을 부를 수 있습니다.

**암기 요소**

- `MenuBar`에 `Menu`를, `Menu`에 `MenuItem`을 추가하고 `Frame.setMenuBar`로 연결합니다.
- 구분선은 `addSeparator()`, 일반 명령은 `addActionListener`와 `actionPerformed`입니다.

## 2. CheckboxMenuItem과 선택 조합 · p.63–65

`CheckboxMenuItem`은 메뉴를 닫아도 선택 여부를 기억합니다. 여러 항목을 켜 둘 수 있으므로 이 예제에서는 빨강·초록·파랑의 조합을 표현할 수 있습니다. 체크 메뉴는 상태 변화 때 `ItemEvent`를 보내고, 현재 값은 `getState()`로 읽습니다.

**[`mnCheck.java`](./lecture-code/mnCheck.java)** — 체크 메뉴 세 개의 현재 상태를 합쳐 RGB 색을 만듭니다. 빨강과 초록을 함께 켜면 노랑이 됩니다.

<details>
<summary>mnCheck 핵심 코드</summary>

```java
// 어느 체크 항목이 바뀌어도 세 항목의 현재 상태를 다시 읽는다.
java.awt.event.ItemListener listener = e -> setBackground(new Color( pal.getState() ? 255 : 0, cho.getState() ? 255 : 0, pa.getState() ? 255 : 0));
// 상태 변화 리스너를 빨강 항목에 연결한다.
pal.addItemListener(listener);
```

</details>

**[`CMenuDemo.java`](./lecture-code/CMenuDemo.java)** — 체크 항목은 `ItemListener`, 종료 같은 일반 메뉴 명령은 `ActionListener`로 나눠 처리하는 종합 메뉴 예제입니다.

<details>
<summary>CMenuDemo 핵심 코드</summary>

```java
// 켜짐과 꺼짐을 관찰할 메뉴 항목이다.
pal.addItemListener(this);
// …
// 한 번 실행되는 종료 명령에는 ActionListener를 등록한다.
m14.addActionListener(this);
// …
// 현재 선택된 채널의 RGB 조합을 화면에 적용한다.
f.setBackground(new Color(r, g, b));
```

</details>

`CMenuDemo`의 `itemStateChanged`는 이벤트를 보낸 메뉴 한 개의 상태만 바꾸는 대신 세 색 메뉴를 모두 검사합니다. 켜진 성분을 255, 꺼진 성분을 0으로 두고 `new Color(r, g, b)`를 적용합니다. 종료 메뉴는 `actionPerformed`로 별도 처리합니다.

**확인.** 빨강과 초록을 켠 뒤 빨강만 끄면 `(255,255,0)`에서 `(0,255,0)`으로 바뀝니다.

**암기 요소**

- `CheckboxMenuItem` → `addItemListener` → `itemStateChanged` → `getState()`.
- 클릭마다 실행하는 명령은 `ActionListener`, 유지되는 설정의 변화는 `ItemListener`로 처리합니다.

## 3. 인쇄 그래픽과 PrintJob · p.66–67

AWT는 운영체제 인쇄 대화상자에서 프린터, 용지와 품질 같은 옵션을 고르게 할 수 있습니다. 화면과 인쇄는 서로 다른 `Graphics`를 사용합니다. `getPrintJob`에서 얻은 작업의 `getGraphics()`가 인쇄 페이지에 그리기 위한 문맥입니다. 일반 컴포넌트의 `print(g)`는 자기 자신을 대상으로 하고, 이 강의 예제의 `printComponents(g)`는 프레임 안의 자식들을 대상으로 합니다.

```text
인쇄 설정 → PrintJob → 페이지 Graphics → printComponents
        → Graphics.dispose() → PrintJob.end()
```

**[`PrintDemo.java`](./lecture-code/PrintDemo.java)** — 프린터 선택 대화상자를 띄우고 프레임 자식을 인쇄 그래픽으로 보냅니다. 인쇄 절차만 확인하려면 대화상자를 취소하면 됩니다.

<details>
<summary>PrintDemo 핵심 코드</summary>

```java
// 인쇄 설정 대화상자를 사용해 작업을 연다. 취소되면 null이다.
PrintJob job = t.getPrintJob(f, "MyPrintJob", null);
// …
// 창 자식의 내용을 화면이 아닌 인쇄용 Graphics에 그린다.
f.printComponents(g);
// …
// 인쇄 그래픽을 반납한 뒤 인쇄 작업을 끝낸다.
job.end();
```

</details>

p.67의 짧은 코드에 p.66의 그리기와 자원 해제 순서를 합쳤습니다. 대화상자를 취소하면 `job`이 `null`이므로 바로 반환합니다. 인쇄가 시작된 경우 `finally`에서 그래픽을 정리한 뒤 작업을 끝냅니다. 인쇄 장치와 대화상자 지원은 운영체제 환경에 따라 달라집니다.

**확인.** 인쇄 대화상자를 취소하는 경로를 따라가 보세요. `getGraphics()`나 프린터로 페이지를 보내는 코드에 도달하지 않습니다.

**암기 요소**

- `getToolkit()` → `getPrintJob(...)` → `job.getGraphics()`.
- `printComponents(g)` 뒤 `g.dispose()`와 `job.end()` 순서로 정리합니다.
- 취소된 `PrintJob`은 `null`입니다.
