---
title: '5.3 이미지, 창 안쪽 영역, XOR 이동'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: '이미지 로딩과 표시 크기를 구분하고 Insets로 창 안을 계산한 뒤 XOR로 그림을 이동한다.'
updatedAt: 2026-12-04
tags: ['Java', 'AWT', 'Image', 'Insets', 'XOR']
---

강의자료 `Chapter 5 · Windows Programming` p.18–26 해설입니다. 이미지 준비와 출력, 창 테두리와 안쪽 영역, 그림을 지우고 이동시키는 순서를 다룹니다.

[ImageAndXorDemo.java 다운로드](./examples/ImageAndXorDemo.java) · [코드 보기](./examples/ImageAndXorDemo.java)

```powershell
javac -encoding UTF-8 ImageAndXorDemo.java
java ImageAndXorDemo
```

창 위쪽에 같은 이미지가 두 크기로 보이고, 그 옆에는 두 사각형의 XOR 결과가 표시됩니다. 아래쪽의 그림은 `Advance XOR step` 버튼으로 표시 → 복원 → 이동 후 표시를 반복합니다. 별도 파일 없이 실행할 수 있으며, PNG·JPEG·GIF 파일의 경로를 넘겨 파일 로딩도 확인할 수 있습니다.

```powershell
java ImageAndXorDemo "C:\Pictures\sample.png"
```

## 1. 이미지 읽기와 그리기 · p.18–19

이미지 객체를 얻는 시점과 화면에 픽셀을 그리는 시점은 분리되어 있습니다. `Toolkit.getDefaultToolkit()`은 기본 AWT 도구 모음을 얻는 정적 호출입니다. 그 결과에 `getImage(String file)`을 호출하면 GIF·JPEG·PNG 같은 이미지 파일에서 픽셀을 얻을 `Image` 객체를 돌려줍니다. 상대 경로는 실행 작업 디렉터리를 기준으로 해석됩니다.

```java
// 실행 작업 디렉터리 기준 상대 경로에서 비동기 로딩할 Image 객체를 얻는다.
Image image = Toolkit.getDefaultToolkit().getImage("images/sample.png");
// 원본 크기 그대로 (10, 30) 위치에 출력한다 (this는 ImageObserver).
g.drawImage(image, 10, 30, this);
// (100, 100) 위치에서 지정한 너비 400, 높이 150에 맞춰 크기를 조절해 그린다.
g.drawImage(image, 100, 100, 400, 150, this);
g.drawRect(100, 100, 400, 150);
```

`grImage`의 첫 호출은 `(10, 30)`에서 원래 크기로 그립니다. 두 번째 호출은 `(100, 100)`에서 너비 400, 높이 150으로 크기를 바꾸므로 원본 비율에 따라 이미지가 늘어날 수 있습니다. 마지막 테두리의 오른쪽 아래는 `(500, 250)`입니다. 이 코드를 `Frame`의 `paint` 안에 두면 `this`는 현재 창 객체이고, 이미지 정보가 준비됐는지 통지받는 `ImageObserver` 자리에 전달할 수 있습니다. `drawImage`는 준비된 부분을 그리고, 그 호출에서 이미지가 완전히 그려졌는지를 `boolean`으로 반환합니다. 이미지 로딩이 진행 중이면 나중에 다시 그릴 수 있습니다.

경로 없이 실행하면 `BufferedImage`로 직접 생성한 그림을 사용합니다. 실행 인자로 파일 경로를 넘기면 `Toolkit.getDefaultToolkit().getImage(path)`에서 얻은 이미지로 위쪽 두 그림을 표시합니다. 원래 크기로 표시한 그림은 실습에서 85×100 영역만 보여주므로, 더 큰 원본은 잘릴 수 있습니다. 그 옆 그림은 파일 크기와 관계없이 150×75에 맞춰 그립니다. 아래쪽 XOR 실습은 어느 경우든 같은 생성 이미지를 써서 배경 복원 동작을 확인할 수 있습니다.

**[`grImage.java`](./lecture-code/grImage.java)** — 상대 경로의 GIF를 읽어 왼쪽에는 원래 크기로, 오른쪽에는 400×150으로 그립니다. 두 번째 그림은 테두리로 크기를 확인할 수 있습니다.

<details>
<summary>grImage 핵심 코드</summary>

```java
// JVM을 시작한 작업 폴더를 기준으로 GIF 경로를 해석한다.
Image img = Toolkit.getDefaultToolkit().getImage( "images/haema.GIF");
// …
// 뒤의 400, 150은 끝점이 아니라 출력 너비와 높이다.
g.drawImage(img , 100, 100, 400, 150, this);
```

</details>

ZIP의 `images/haema.GIF`와 `images/cha.GIF`는 실행에 필요한 경로와 형식을 그대로 맞춘 실습용 그림입니다. ZIP을 푼 폴더에서 실행해야 예제의 상대 경로가 맞습니다.

**확인.** `drawImage(image, 100, 100, 400, 150, this)`의 `400, 150`을 끝점으로 해석하면 어디에서 틀릴까요? 이 값은 시작점부터 더할 너비와 높이입니다.

**암기 요소**

- `Toolkit.getDefaultToolkit().getImage(file)`로 이미지 객체를 얻습니다.
- `drawImage(image, x, y, observer)`는 원래 크기, `drawImage(image, x, y, width, height, observer)`는 지정 크기를 사용합니다.
- 마지막 인자는 `ImageObserver`이며, 이미지 준비 상태를 전달받습니다.

## 2. 전체 창과 안쪽 영역 · p.20–21

창 전체 크기와 내용을 놓을 수 있는 안쪽 크기는 다릅니다. `Dimension`은 전체 너비와 높이를 들고 있고, `Insets`는 네 가장자리의 여백을 각각 나타냅니다. 제목 표시줄과 테두리의 크기는 실행 환경에 따라 달라질 수 있습니다.

```text
전체 창
┌───────────────────────────┐
│           top             │
│ left  ┌───────────┐ right │
│       │ 안쪽 영역 │       │
│       └───────────┘       │
│          bottom           │
└───────────────────────────┘
```

`grSizeInsets`는 전체 크기를 얻고 네 여백을 읽어 이미지 크기를 계산합니다. 이어 전체 너비·높이와 네 여백을 각각 출력합니다. p.20의 `size()`와 `insets()`는 예전 호출 형태입니다. p.21의 예제처럼 `getSize()`와 `getInsets()`를 사용합니다.

```java
// 제목 표시줄과 테두리를 포함한 창 전체 크기를 구한다.
Dimension size = frame.getSize();
// 상·하·좌·우 창 장식(여백) 두께를 구한다.
Insets insets = frame.getInsets();
// 전체 크기에서 양쪽 여백을 빼 실제 그릴 수 있는 내부 너비와 높이를 계산한다.
int width = size.width - insets.left - insets.right;
int height = size.height - insets.top - insets.bottom;
```

전체가 `500 × 300`이고 왼쪽·오른쪽이 각각 8, 위가 30, 아래가 8이라면 안쪽은 `484 × 262`입니다. 프레임 좌표계에서 그 영역의 시작점은 `(8, 30)`입니다. 강의 코드는 안쪽 너비·높이를 사용하면서 이미지 시작점을 `(30, 30)`으로 고정합니다. 따라서 너비와 높이를 바르게 계산해도 시작점이 다르면 안쪽 영역과 정확하게 겹치지 않습니다.

**[`grSizeInsets.java`](./lecture-code/grSizeInsets.java)** — 창 전체 크기와 네 여백을 출력하고, 뺄셈으로 얻은 크기의 이미지를 `(30, 30)`에서 그립니다.

<details>
<summary>grSizeInsets 핵심 코드</summary>

```java
// 창 장식과 경계에 쓰인 상하좌우 여백을 읽는다.
Insets    in = getInsets();
// …
// 그리기 시작점과 계산한 이미지 크기는 별개의 값이다.
g.drawImage(img, 30,30, cpok,cnpi, this);
```

</details>

**확인.** 실습 창을 열면 하단에 그 환경의 전체 크기와 안쪽 크기가 표시됩니다. 자신의 창에서 제목 표시줄이나 테두리 여백이 달라지면 같은 전체 크기에서 안쪽 값도 달라집니다.

**암기 요소**

- `getSize()` → `Dimension.width`, `Dimension.height`.
- `getInsets()` → `top`, `left`, `bottom`, `right`.
- 안쪽 크기는 너비에서 좌우를, 높이에서 상하를 각각 뺍니다. 프레임 좌표계에서 안쪽 시작점은 `(left, top)`입니다.

## 3. XOR로 기존 그림 복원하고 이동하기 · p.22–26

보통 그리기는 기존 픽셀 위에 새 색을 씁니다. XOR 모드에서는 기존 픽셀과 새 그리기 픽셀, 지정한 XOR 색을 함께 사용합니다. 같은 픽셀에 동일한 조합을 두 번 적용하면 바뀐 비트가 다시 뒤집혀 원래 픽셀이 돌아옵니다. `setPaintMode()`를 호출하면 평상시 그리기 모드로 되돌릴 수 있습니다.

`grXORmode`에서는 흰 배경 위에 기존 모드로 빨간 사각형을 그립니다. 그다음 그래픽 색을 빨강으로 유지한 채 `setXORMode(Color.BLUE)`를 호출하고 위치를 옮겨 사각형을 그립니다. 첫 사각형과 겹치는 곳에는 기존 빨강, 바깥에는 기존 흰색이 있어서 각각 다른 결과가 보입니다. 실습의 위쪽 오른편에서도 두 사각형을 비교할 수 있습니다. 겹치는 영역은 파랑으로, 두 번째 사각형만 그려진 흰 영역은 초록으로 보입니다. 같은 빨강으로 그려도 기존 배경에 따라 결과가 달라지는 예입니다.

`grYeeDong`은 이 성질을 이동에 이용합니다. 먼저 안쪽 크기를 이용하여 임의의 위치에 원 500개로 배경을 그립니다. `(int)(Math.random() * 10)`으로 만든 원의 크기는 0~9, 같은 방식으로 255를 곱한 RGB 성분은 0~254입니다. 그다음 흰색을 XOR 색으로 지정하고, x가 10인 자리에서 너비 100·높이 200인 이미지를 이동시킵니다.

| 순서 | 호출과 화면 변화 |
|---|---|
| 1 | 현재 x에 그림을 XOR로 표시합니다(이미지가 이미 로드된 경우). |
| 2 | 그림이 보이는 상태에서 잠시 기다립니다. |
| 3 | 같은 x·y·크기와 XOR 설정으로 다시 그려 배경을 복원합니다. |
| 4 | x에 10을 더하고 다음 반복에서 새 위치에 그립니다. |
| 5 | 반복 종료 뒤 최종 위치에 한 번 그려 그림을 남깁니다. |

`grYeeDong`의 반복문은 앞 절의 `drawImage()`처럼 반환값(`boolean`)을 확인하지 않으므로, `Toolkit.getImage()` 비동기 로드가 끝나기 전에는 첫 그리기와 XOR 배경 복원이 기대대로 완결되지 않을 수 있습니다. 원본 반복 조건인 `x + 100 < clientWidth - 20`은 그림의 오른쪽 끝과 오른쪽 여백을 비교합니다. 원본의 짧은 빈 반복문은 대기 역할을 흉내 냅니다. 실습은 이 간격을 버튼으로 제어하고, `BufferedImage`에 동일한 그림을 XOR로 그리므로 단계 사이에 창을 다시 그려도 배경이 통째로 바뀌지 않습니다. 버튼을 처음 누르면 왼쪽에 나타난 그림이 사라지고, 다음에 누르면 오른쪽으로 이동한 자리에서 다시 보입니다.

**[`grXORmode.java`](./lecture-code/grXORmode.java)** — 빨간 사각형을 그린 뒤 파랑 XOR 색을 설정하고, 두 번째 사각형이 첫 번째와 겹치는 영역을 관찰합니다.

<details>
<summary>grXORmode 핵심 코드</summary>

```java
// 새 색과 기존 픽셀을 XOR로 결합하도록 바꾼다.
g.setXORMode(Color.blue);
// 빨간 배경 위와 흰 배경 위의 결과가 다르게 보인다.
g.fillRect(100,50, 200,100);
```

</details>

**[`grYeeDong.java`](./lecture-code/grYeeDong.java)** — 임의 색의 원 500개 위에서 GIF를 그렸다가 같은 좌표로 다시 그려 배경을 복원합니다. 원본의 대기 반복은 실행 환경에 따라 화면에서 거의 보이지 않을 수 있습니다.

<details>
<summary>grYeeDong 핵심 코드</summary>

```java
// 이후 같은 설정에서 두 번 적용하면 배경을 복원할 수 있다.
g.setXORMode(Color.white);
// …
// 기존 좌표에서 배경을 복원한 뒤에만 x를 이동시킨다.
x += 10;
```

</details>

**확인.** 그림을 복원하기 전에 x를 더하면 무슨 일이 생길까요? 두 번째 그리기가 다른 픽셀에 적용되므로 이전 그림의 일부가 남고 겹치는 부분도 원래 배경으로 돌아오지 않을 수 있습니다.

**암기 요소**

- `g.setXORMode(color)`로 지정하고 `g.setPaintMode()`로 일반 그리기 모드로 돌아옵니다.
- 같은 배경에서 같은 그림을 **같은 위치·크기·설정**으로 두 번 적용하면 배경을 복원합니다.
- 이동은 **표시 → 대기 → 기존 위치 복원 → 좌표 변경 → 새 위치에 표시** 순서입니다.
