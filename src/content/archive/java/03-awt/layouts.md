---
title: "AWT 레이아웃: 컴포넌트의 위치와 크기"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 02"
summary: "컨테이너와 레이아웃 관리자를 정의하고, 배치 규칙에 따라 버튼의 위치와 크기가 정해지는 방식을 비교한다."
updatedAt: 2026-12-22
tags: ["Java", "AWT", "레이아웃"]
---

**레이아웃 관리자**(layout manager)는 창 안에 넣은 버튼이나 글상자의 위치와 크기를 정하는 객체다. 좌표를 직접 적는 대신 배치 규칙을 고르면, 창의 크기가 바뀔 때도 규칙에 맞춰 다시 배치된다.

이 글은 AWT의 세 가지 기본 레이아웃을 비교하고, 창의 크기가 정해지는 방식을 설명한다.

## 컴포넌트와 컨테이너

**컴포넌트**는 버튼, 글상자처럼 화면에 놓이는 요소다. **컨테이너**는 다른 컴포넌트를 담을 수 있는 컴포넌트다. 창인 `Frame`과, 창 안에서 영역을 나누는 `Panel`이 컨테이너다.

`add()`로 컨테이너에 컴포넌트를 넣으면 그 컨테이너의 레이아웃 관리자가 자리를 정한다. 레이아웃은 `setLayout()`으로 바꾸며, 바꾸지 않았을 때의 기본값이 서로 다르다.

| 컨테이너 | 기본 레이아웃 |
|---|---|
| `Frame` | `BorderLayout` |
| `Panel` | `FlowLayout` |

컴포넌트마다 자신을 표시하기에 알맞은 **선호 크기**(preferred size)가 있다. 레이아웃의 차이는 이 선호 크기를 얼마나 따르는지에서 나타난다.

## 세 가지 기본 레이아웃

| 레이아웃 | 위치를 정하는 규칙 | 크기를 정하는 규칙 |
|---|---|---|
| `FlowLayout` | 넣은 순서대로 왼쪽에서 오른쪽으로. 자리가 모자라면 다음 줄 | 선호 크기 그대로 |
| `BorderLayout` | 동, 서, 남, 북, 가운데 중 지정한 영역 | 가운데가 남는 공간을 모두 차지 |
| `GridLayout` | 정해진 행과 열에 왼쪽 위부터 차례로 | 모든 칸이 같은 크기 |

![레이아웃과 창의 너비를 바꾸면서 버튼의 위치와 크기를 비교한다.](./figures/layouts.html)

### FlowLayout

```java
frame.setLayout(new FlowLayout());
frame.add(new Button("B1"));
frame.add(new Button("B2"));
```

줄마다 가운데 정렬이 기본이다. 버튼의 크기는 창이 커져도 변하지 않는다.

### BorderLayout

```java
frame.add(new Button("NORTH"),  BorderLayout.NORTH);
frame.add(new Button("CENTER"), BorderLayout.CENTER);
frame.add(new Button("SOUTH"),  BorderLayout.SOUTH);
```

위아래(`NORTH`, `SOUTH`)는 높이만 선호 크기를 따르고 너비는 창에 맞춘다. 좌우(`WEST`, `EAST`)는 너비만 선호 크기를 따른다. 나머지 공간은 `CENTER`가 채운다.

한 영역에는 컴포넌트를 하나만 놓을 수 있다. 영역을 적지 않고 `add(button)`만 쓰면 `CENTER`에 놓이므로, 그렇게 버튼 세 개를 넣으면 **마지막 버튼만** 보인다.

### GridLayout

```java
frame.setLayout(new GridLayout(2, 3));   // 2행 3열
```

첫 행을 왼쪽부터 채운 뒤 다음 행으로 넘어간다. 칸을 다 채우지 않으면 남은 칸은 비어 있다.

## 창의 크기: pack()과 setSize()

- **`setSize(w, h)`**는 창의 크기를 직접 정한다. 그 크기 안에서 레이아웃이 컴포넌트를 배치한다.
- **`pack()`**은 담긴 컴포넌트의 선호 크기에 맞춰 창의 크기를 정한다.

둘 다 창의 크기를 바꾸므로 **나중에 부른 쪽**이 적용된다. 크기가 300×200으로 지정된 창을 만들 때 `pack()`으로 끝내면 지정한 크기가 사라진다.

## Panel로 나누어 배치하기

레이아웃 하나로 표현하기 어려운 화면은 `Panel`로 영역을 나눈다. `Panel`도 컨테이너이므로 자기 레이아웃을 따로 가진다.

```java
Panel buttons = new Panel();              // 기본 FlowLayout
buttons.add(new Button("Start"));
buttons.add(new Button("Close"));

frame.add(new TextArea(), BorderLayout.CENTER);
frame.add(buttons, BorderLayout.SOUTH);   // 버튼 묶음을 아래쪽에
```

버튼 두 개는 `Panel`의 `FlowLayout`에 따라 나란히 놓이고, `Panel` 전체는 `Frame`의 `BorderLayout`에 따라 아래쪽에 놓인다. 글상자는 남는 공간을 모두 차지한다.

<details>
<summary>확인 문제 · 창을 넓히면 버튼도 함께 넓어지는 레이아웃은?</summary>

`GridLayout`과 `BorderLayout`이다. `GridLayout`은 창을 같은 크기로 나누므로 모든 버튼이 넓어진다. `BorderLayout`은 `NORTH`, `SOUTH`, `CENTER`의 버튼이 넓어지고 `WEST`, `EAST`는 너비를 유지한다. `FlowLayout`은 버튼의 크기를 유지한 채 한 줄에 들어가는 개수만 달라진다.

</details>

[예제 코드 내려받기](./code/layouts.zip) · `java LayoutDemo flow`처럼 이름(`flow`, `border`, `grid`, `nested`)을 주면 해당 배치의 창이 열린다. JDK 21에서 실행해 확인했다.
