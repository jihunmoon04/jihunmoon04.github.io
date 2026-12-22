---
title: "AWT 창과 paint(): 화면을 그리는 방식"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 01"
summary: "AWT의 Frame과 paint()를 정의하고, 그리기 코드가 언제 실행되며 화면을 바꾸려면 무엇을 해야 하는지 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "AWT", "Graphics"]
---

**AWT**(Abstract Window Toolkit)는 창, 버튼, 그림 같은 화면 요소를 다루는 Java의 기본 라이브러리다. 그중 **`Frame`**은 제목 표시줄과 테두리가 있는 창을, **`paint()`**는 그 창에 내용을 그리는 메서드를 뜻한다.

AWT에서 그리기 코드는 원하는 때에 직접 실행하는 것이 아니라 AWT가 필요할 때 호출한다. 이 글은 창을 만드는 방법과 함께 **`paint()`가 실행되는 시점**을 설명한다.

## Frame으로 창 만들기

`Frame` 객체를 만들고, 크기를 정하고, 화면에 표시하는 세 단계를 거친다.

```java
Frame frame = new Frame("paint 예제");   // 제목
frame.setSize(400, 240);                 // 너비, 높이(픽셀)
frame.setVisible(true);                  // 화면에 표시
```

객체를 만드는 것만으로는 창이 나타나지 않는다. 또한 닫기 단추를 눌러도 저절로 닫히지 않으므로, 창 닫기 이벤트를 처리하는 코드를 [리스너](/archive/java/03-awt/events)로 등록해야 한다.

그림을 그리려면 `Frame`을 상속해 `paint()`를 재정의한다.

## paint()와 Graphics

**`paint(Graphics g)`**는 창의 내용을 그리는 메서드다. **`Graphics`**는 그리기 메서드와 현재 색, 글꼴을 가진 객체로, AWT가 인자로 넘겨준다.

```java
public class BoxWindow extends Frame {
    private int boxX = 20;

    @Override
    public void paint(Graphics g) {
        Insets in = getInsets();
        g.setColor(Color.BLUE);
        g.fillRect(in.left + boxX, in.top + 40, 80, 50);
    }
}
```

`paint()`는 프로그램이 직접 부르지 않는다. 다음과 같은 때에 AWT가 호출한다.

- 창이 처음 화면에 나타날 때
- 창의 크기가 바뀌거나 가려졌던 부분을 다시 보여 줘야 할 때
- 프로그램이 `repaint()`로 요청했을 때

그래서 `paint()`는 여러 번 실행되어도 같은 결과가 나와야 한다. 그릴 내용은 `boxX`처럼 **필드에 저장**해 두고, `paint()`는 그 값을 읽어 그리기만 한다.

## repaint()

**`repaint()`**는 화면을 다시 그려 달라고 AWT에 요청하는 메서드다. 화면을 바꾸는 순서는 언제나 같다.

1. 필드의 값을 바꾼다.
2. `repaint()`를 호출한다.
3. 잠시 뒤 AWT가 `paint()`를 호출하고, 바뀐 값으로 화면을 그린다.

```java
boxX += 30;
repaint();
```

`repaint()`는 요청만 남기고 곧바로 돌아온다. 요청이 여러 번 쌓이면 AWT가 하나로 합칠 수 있다. 버튼을 처리하는 스레드에서 `repaint()`를 연달아 100번 부르고 `paint()`가 실행된 횟수를 세어 보았다.

```text
요청 직후 paint 실행 횟수: 0
잠시 뒤 paint 실행 횟수: 1
```

따라서 `paint()`가 실행되는 횟수에 맞춰 값을 바꾸면 안 된다. 위치를 옮기는 계산은 `paint()` 밖에서 한다.

## 좌표계와 Insets

창의 좌표는 왼쪽 위가 `(0, 0)`이고 오른쪽으로 갈수록 x가, **아래로 갈수록 y가** 커진다. `Frame`의 `(0, 0)`은 테두리를 포함한 창 전체의 모서리다. 그대로 그리면 제목 표시줄에 가려질 수 있다.

**`Insets`**는 제목 표시줄과 테두리가 차지하는 네 방향의 두께다. 안쪽 영역은 `(left, top)`에서 시작한다.

![창 전체의 원점과 안쪽 영역의 원점. 두께는 운영체제에 따라 다르다.](./figures/insets.svg)

안쪽 영역의 크기를 구할 때는 양쪽 두께를 모두 뺀다.

```java
int width  = getWidth()  - in.left - in.right;
int height = getHeight() - in.top  - in.bottom;
```

## 자주 쓰는 그리기 메서드

| 메서드 | 그리는 것 | 인자에서 주의할 점 |
|---|---|---|
| `drawLine(x1, y1, x2, y2)` | 선 | 시작점과 끝점의 좌표 |
| `drawRect(x, y, w, h)` | 사각형 | 뒤의 두 값은 끝점이 아니라 너비와 높이 |
| `drawOval(x, y, w, h)` | 타원 | 중심이 아니라 타원을 둘러싼 사각형의 왼쪽 위 |
| `drawPolygon(xs, ys, n)` | 다각형 | x 배열, y 배열, 점의 개수 |
| `drawString(s, x, y)` | 글자 | y는 글자 위쪽이 아니라 기준선의 위치 |

이름의 `draw`를 `fill`로 바꾼 `fillRect`, `fillOval`, `fillPolygon`은 안쪽을 채운다. `setColor()`로 정한 색은 그 뒤에 그리는 것부터 적용된다.

<details>
<summary>확인 문제 · paint() 안에서 boxX += 30을 하면 어떻게 될까?</summary>

사각형이 클릭과 관계없이 움직인다. `paint()`는 창의 크기가 바뀌거나 가려졌다 나타날 때도 실행되므로, 그때마다 `boxX`가 늘어난다. 반대로 `repaint()`를 여러 번 요청해도 한 번으로 합쳐지면 한 칸만 움직인다. 이동 거리가 화면을 그린 횟수에 따라 달라지는 셈이다.

</details>

[예제 코드 내려받기](./code/paint.zip) · `BoxWindow`는 클릭할 때마다 사각형을 옮기고, `RepaintCount`는 `paint()`가 실행된 횟수를 센다. JDK 21에서 실행해 확인했다.
