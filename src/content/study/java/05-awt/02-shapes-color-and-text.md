---
title: '5.2 좌표로 도형과 글자 그리기'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: '선과 사각형부터 호, 다각형, RGB와 글자 기준선까지 Graphics 메서드의 인자를 해석한다.'
updatedAt: 2026-12-04
tags: ['Java', 'AWT', 'Graphics', 'Color', 'Font']
---

강의자료 `Chapter 5 · Windows Programming` p.8–17 해설입니다. 창에 전달된 `Graphics` 객체로 좌표와 크기를 표현하고, 언제 현재 색이나 글꼴이 적용되는지 살펴봅니다.

[ShapeDrawingDemo.java 다운로드](./examples/ShapeDrawingDemo.java) · [코드 보기](./examples/ShapeDrawingDemo.java)

```powershell
javac -encoding UTF-8 ShapeDrawingDemo.java
java ShapeDrawingDemo
```

창에 선과 사각형, 타원과 호, 다각형, 색상과 문자열이 순서대로 나타납니다.

## 1. 좌표계와 선·사각형 · p.8–9

그리기 영역의 왼쪽 위가 원점 `(0, 0)`입니다. 화면 오른쪽으로 갈수록 x가 커지고 아래로 갈수록 y가 커집니다. 점 두 개로 선을 그릴 때는 끝점을 전달합니다. 사각형은 왼쪽 위 한 점과 그 점에서 오른쪽·아래로 갈 길이를 전달합니다.

| `grLineRect`의 호출 | 화면에 그려지는 결과 |
|---|---|
| `drawLine(10, 30, 400, 30)` | 두 점의 y가 같은 가로선. |
| `drawRect(10, 50, 80, 200)` | 왼쪽 위 `(10, 50)`, 오른쪽 아래 `(90, 250)`인 테두리. |
| `fillRect(110, 50, 80, 200)` | `(110, 50)`에서 시작하는 너비 80, 높이 200의 채운 사각형. |
| `drawRoundRect(200, 50, 80, 200, 10, 30)` | 모서리 호의 가로·세로 크기가 10·30인 테두리. |
| `fillRoundRect(300, 50, 80, 200, 30, 10)` | 모서리 호가 가로로 더 넓고 안쪽이 채워진 사각형. |

두 둥근 모서리 예제를 비교하면 마지막 두 인자가 모서리에만 적용된다는 것을 볼 수 있습니다. 각 모서리에 작은 타원을 그려 넣는다고 생각하면 됩니다. 마지막 두 인자는 그 타원을 감싸는 사각형의 너비와 높이이고, 모서리 하나에는 타원 둘레의 4분의 1이 쓰입니다. 실습 파일은 한 화면에 보이도록 y와 높이를 줄여 배치했습니다.

**[`grLineRect.java`](./lecture-code/grLineRect.java)** — 두 끝점으로 선을 그리고, 왼쪽 위와 크기로 사각형을 그립니다. 둥근 사각형 두 개의 마지막 인자를 바꿔 모서리 차이를 비교하세요.

<details>
<summary>grLineRect 핵심 코드</summary>

```java
// 앞의 두 수와 뒤의 두 수가 각각 한 끝점을 이룬다.
g.drawLine(10, 30, 400,30);
// …
// 마지막 두 값은 모서리 곡선의 폭과 높이다.
g.drawRoundRect(200,50, 80,200, 10,30);
```

</details>

**확인.** `drawLine(20, 50, 20, 120)`에서는 어느 축의 값만 변할까요? x가 20으로 같고 y만 커지므로 아래로 이어지는 세로선입니다.

**암기 요소**

- `drawLine(x1, y1, x2, y2)`는 두 끝점을 받습니다.
- `drawRect`·`fillRect`의 인자는 `x, y, width, height`입니다.
- `drawRoundRect`·`fillRoundRect`는 끝에 `arcWidth, arcHeight`가 붙습니다. `draw`는 테두리, `fill`은 내부를 그립니다.

## 2. 타원과 호 · p.10–11

타원과 호를 그릴 때는 도형을 감싸는 가상의 사각형을 먼저 잡습니다. 왼쪽 위 좌표와 너비·높이를 정하면 그 안에 들어갈 타원이 결정됩니다. 너비와 높이가 같으면 원입니다. `drawOval`은 타원의 테두리를, `fillOval`은 안쪽을 그립니다.

```text
                90° (위)
                   ↑
180° (왼쪽)   ←  중심  →   0° (오른쪽)
                   ↓
               270° (아래)
```

`grOvalArc`는 `drawOval(10, 30, 150, 250)`으로 세로로 긴 타원을 그립니다. `drawArc(200, 30, 150, 250, 30, 270)`은 두 번째 가상 사각형에서 오른쪽 위 30° 방향에서 시작해 양의 방향으로 270°만큼 진행해 300° 방향에서 끝납니다. 양의 방향은 화면에서 반시계 방향입니다. `fillArc(400, 30, 150, 250, 30, 270)`은 같은 각도 범위에서 중심까지 연결한 부채꼴 영역을 채웁니다.

**[`grOvalArc.java`](./lecture-code/grOvalArc.java)** — 세로로 긴 타원과 시작 각도 30°에서 270°만큼 도는 호를 나란히 그립니다. 세 번째 그림은 중심까지 연결한 영역을 채웁니다.

<details>
<summary>grOvalArc 핵심 코드</summary>

```java
// 지정한 사각형에 맞춰 타원의 테두리를 그린다.
g.drawOval(10,30, 150,250);
// …
// 30도에서 시작하여 270도만큼 반시계 방향으로 그린다.
g.drawArc(200,30, 150,250,  30, 270);
// …
// 같은 각도 범위를 안쪽까지 채운다.
g.fillArc(400, 30, 150, 250,  30, 270);
```

</details>

**확인.** `drawArc(..., 90, 180)`은 어느 쪽 반원을 그릴까요? 위에서 시작해 왼쪽을 거쳐 아래까지 이동하므로 왼쪽 반원을 그립니다.

**암기 요소**

- `drawOval(x, y, width, height)`와 `fillOval`은 타원을 감싸는 사각형을 받습니다.
- `drawArc`와 `fillArc`의 다섯째 인자는 `startAngle`, 여섯째는 `arcAngle`입니다. 끝 방향은 시작 각도에 회전량을 더해 구합니다.
- 0°는 오른쪽, 양의 회전은 반시계 방향입니다.

## 3. 다각형과 좌표 배열 · p.12–13

`drawPolygon`은 같은 인덱스의 x와 y를 한 점으로 짝지어 순서대로 연결합니다. 끝점과 시작점이 다르면 두 점을 이어 폐곡선을 만듭니다. `fillPolygon`은 그 안쪽을 채웁니다.

강의의 `grPolygon`은 `(30,140) → (200,50) → (250,70) → (400,30) → (450,140)` 순으로 점을 저장하고, 배열의 마지막에 첫 점 `(30,140)`을 한 번 더 넣습니다. 첫 번째 호출은 `x.length - 1`을 전달하므로 다섯 점을 사용합니다. 이 경우에도 `drawPolygon`이 닫는 선을 그립니다. 두 번째 호출 전에는 모든 y에 150을 더하고 여섯 점을 전달합니다. 마지막 점이 이미 첫 점과 일치하므로 같은 모양이 아래로 150만큼 이동합니다. 또 150을 더한 세 번째 호출은 다섯 점으로 내부를 채웁니다.

실습에서는 끝점을 생략한 테두리, 끝점을 반복한 테두리, 채운 다각형을 왼쪽부터 나란히 배치했습니다. 첫 두 다각형의 모양이 같은지 보세요. 강의 예제에서 x 배열 선언 뒤에 보이는 불필요한 닫는 중괄호는 실습에 들어가지 않습니다.

**[`grPolygon.java`](./lecture-code/grPolygon.java)** — 첫 호출로 닫힌 윤곽을 만들고, 각 y에 150씩 더해 아래로 옮긴 윤곽과 채운 다각형을 그립니다.

<details>
<summary>grPolygon 핵심 코드</summary>

```java
// 마지막에 반복한 점을 빼도 윤곽은 닫힌다.
g.drawPolygon(x, y, x.length-1);
// …
// x는 유지하고 모든 꼭짓점의 y를 늘려 전체 모양을 아래로 옮긴다.
for (int i=0 ; i<x.length ; i++)           y[i] += 150;
// …
// 점들을 연결해 만들어진 내부를 현재 색으로 채운다.
g.fillPolygon(x, y, x.length-1);
```

</details>

**확인.** `x = {10, 50, 100}`, `y = {20, 80, 30}`일 때 두 번째 점과 마지막 연결은 무엇일까요? 두 번째 점은 `(50, 80)`이고, 마지막에는 `(100, 30)`에서 `(10, 20)`으로 돌아옵니다.

**암기 요소**

- `drawPolygon(int[] x, int[] y, int n)`의 `n`은 사용할 점의 개수입니다.
- `(x[i], y[i])`가 한 점입니다. 시작점을 배열 끝에 반복하지 않아도 다각형이 닫힙니다.

## 4. 배경과 그리기 색 · p.14–15

컴포넌트의 배경색은 `setBackground`로 정하고, 그 배경 위에 이어서 그릴 도형이나 문자의 색은 `Graphics.setColor`로 바꿉니다. 한 번 그린 사각형의 색은 나중에 `setColor`를 호출해도 소급해서 바뀌지 않습니다.

`grColor`는 노란 배경에 먼저 빨간 사각형 테두리를 그리고, 다음 호출 전 그래픽 색을 `new Color(150, 200, 250)`으로 바꿔 아래 사각형을 채웁니다. RGB는 빨강, 초록, 파랑 성분의 순서이며 각 성분은 0~255입니다. AWT가 제공하는 색 상수로는 `BLACK`, `BLUE`, `CYAN`, `DARK_GRAY`, `GRAY`, `GREEN`, `LIGHT_GRAY`, `MAGENTA`, `ORANGE`, `PINK`, `RED`, `WHITE`, `YELLOW`가 있습니다. 강의 예제의 `Color.red`와 실습의 `Color.RED`는 같은 색을 가리킵니다.

**[`grColor.java`](./lecture-code/grColor.java)** — 노란 배경 위에서 현재 색을 빨강에서 RGB `(150, 200, 250)`으로 바꾸고, 각 시점에 그린 사각형을 비교합니다.

<details>
<summary>grColor 핵심 코드</summary>

```java
// 이 창의 배경색을 지정한다.
setBackground(Color.yellow);
// …
// 이 다음 그리기 작업에서 사용할 RGB 색을 지정한다.
g.setColor(new Color(150,200,250));
```

</details>

**확인.** 채운 사각형 뒤에 `setColor(Color.BLUE)`를 넣으면 무엇이 파랗게 바뀔까요? 그 호출 이후에 추가로 그리는 도형이나 글자에 파랑이 적용됩니다.

**암기 요소**

- `component.setBackground(Color)`는 배경, `g.setColor(Color)`는 이후 그리기의 색을 설정합니다.
- `new Color(r, g, b)`는 빨강·초록·파랑 순서이며 각 값은 0~255입니다.

## 5. 글꼴과 문자열의 기준선 · p.16–17

`drawString`은 그래픽 문맥에 설정된 글꼴과 색으로 문자열을 그립니다. x는 문자열을 놓기 시작하는 위치이고 y는 글자가 올라앉는 **기준선**입니다. 대부분의 글자 획은 기준선 위에 놓이고, 일부 획은 아래로 내려갈 수 있습니다.

```java
// 현재 Graphics 문맥의 기본 글꼴로 기준선 y=40에 그린다.
graphics.drawString("Default font", 20, 40);
// 이후 drawString 호출에 적용할 논리 글꼴(Dialog, 굵게, 30pt)을 설정한다.
graphics.setFont(new Font("Dialog", Font.BOLD, 30));
graphics.drawString("Bold 30 pt", 20, 80);
// 굵게+기울임 스타일을 비트 OR(|)로 결합해 36pt로 그린다.
graphics.setFont(new Font("Dialog", Font.BOLD | Font.ITALIC, 36));
graphics.drawString("Bold italic 36 pt", 20, 130);
```

`grMunJaYul`은 기본 글꼴 문자열, 30포인트 굵은 글자, 50포인트 굵은 기울임 글자를 서로 다른 기준선에 그립니다. 실습은 실행 환경에 따라 설치 글꼴이 달라지는 점을 고려해 Java의 논리 글꼴 `Dialog`를 사용합니다. 글꼴 객체 생성과 그래픽 문맥에 적용하는 호출이 각각 필요합니다. `Component.setFont`는 컴포넌트 글꼴을 설정하는 별도 메서드입니다.

**[`grMunJaYul.java`](./lecture-code/grMunJaYul.java)** — 기본 글꼴, 굵은 30포인트, 굵고 기울인 50포인트로 그림에 문자를 그립니다. 각 `drawString`의 y가 기준선입니다.

<details>
<summary>grMunJaYul 핵심 코드</summary>

```java
// 이미 만든 Font 객체를 현재 Graphics에 적용한다.
g.setFont(fnt);
// …
// 140은 글자 기준선의 y 좌표다.
g.drawString(str, 10,140);
```

</details>

**확인.** 세 번째 `drawString` 앞의 `graphics.setFont(...)`를 빼면 어떤 스타일이 적용될까요? 직전에 설정한 30포인트 굵은 글꼴이 계속 적용됩니다.

**암기 요소**

- `new Font(name, style, size)`의 크기 단위는 포인트입니다.
- `Font.PLAIN`, `Font.BOLD`, `Font.ITALIC`을 쓰며, 굵게와 기울임은 `Font.BOLD | Font.ITALIC`으로 조합합니다.
- `g.setFont(font)`으로 적용한 뒤 `g.drawString(text, x, y)`을 호출합니다. y는 기준선입니다.
