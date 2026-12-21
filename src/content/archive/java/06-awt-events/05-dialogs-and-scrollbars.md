---
title: '6.5 대화상자와 스크롤바'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.44–59 · 대화상자의 소유자와 모달 정책, 파일 선택 결과와 스크롤바 조정 이벤트를 추적한다.'
updatedAt: '2026-12-02T18:00:00+09:00'
tags: ["Java","AWT","Dialog","FileDialog","Scrollbar"]
---

강의자료 Chapter 6 p.44–59 해설입니다. 임시 창으로 값을 받거나, 스크롤바의 수치를 화면에 바로 반영하는 예제를 살펴봅니다.

## 1. Dialog의 소유자와 모달 동작 · p.44–50

`Dialog`는 `Window`를 상속한 보조 창입니다. 소유자를 지정하면 보조 창이 어떤 창에 속하는지 정할 수 있습니다. 소유 창이 숨겨지거나 최소화되면 표시 중인 대화상자도 함께 숨겨질 수 있습니다. 기본 배치는 `BorderLayout`이고, 창의 제목 표시줄과 테두리 크기는 표시 가능해진 뒤 `getInsets()`로 확인할 수 있습니다.

**모달** 대화상자에서는 정해진 범위의 다른 창 입력이 잠깁니다. 확인이나 취소를 받아 다음 처리를 해야 할 때 쓰입니다. **비모달** 대화상자를 띄우면 부모 창과 대화상자를 함께 조작할 수 있습니다. 강의의 생성자 `Dialog(Frame owner, String title, boolean modal)`에서 `false`는 비모달이며, p.47에는 소유자가 `Dialog`인 생성자와 제목·모달 여부를 생략하는 형태도 나옵니다.

| p.48 메서드 | 역할 |
|---|---|
| `setTitle`·`getTitle` | 제목 설정·조회 |
| `setModal`·`isModal`, `setResizable`·`isResizable` | 입력 제약 및 크기 조절 설정·조회 |
| `setVisible(true/false)` | 표시하거나 숨깁니다. 강의 표의 `show()`·`hide()`에 해당하는 호출입니다. |
| `dispose()` | 창의 화면 자원을 해제하고 모달 표시에서 대기 중이었다면 호출을 반환시킵니다. |
| `addNotify()`, `paramString()` | 네이티브 화면 자원 연결, 상태 문자열을 위한 메서드입니다. 보통 애플리케이션은 표시와 닫기 메서드를 호출합니다. |

**[`CheckboxDialogDemo.java`](./lecture-code/CheckboxDialogDemo.java)** — 세 체크박스의 켜짐 여부를 RGB로 변환하고 확인 버튼에서 배경색을 적용한 뒤 대화상자를 닫습니다.

<details>
<summary>CheckboxDialogDemo 핵심 코드</summary>

```java
// 현재 프레임을 소유자로 지정하고 false로 비모달 대화상자를 만든다.
Dialog saekDlg = new Dialog(this, "프레임 바탕색 설정", false);
// …
// 확인을 눌렀을 때 선택 상태를 읽어 배경에 적용한다.
done.addActionListener(e -> {
```

</details>

**[`DialogDemo.java`](./lecture-code/DialogDemo.java)** — 색 버튼을 누를 때마다 RGB의 한 성분으로 배경을 바꾸고, 확인을 누르면 적용한 색을 유지한 채 비모달 대화상자를 닫습니다. 명령 문자열은 equals로 비교합니다.

<details>
<summary>DialogDemo 핵심 코드</summary>

```java
// 대화상자의 소유자는 f이며 false이면 부모 창과 함께 조작할 수 있다.
saekDlg = new Dialog(f, "프레임 바탕색 설정", false);
// …
// 확인 버튼에서는 배경을 새로 바꾸지 않고 대화상자만 닫는다.
if(e.getActionCommand().equals("확인")) {
```

</details>

`CheckboxDialogDemo`는 체크 표시들을 한꺼번에 읽어 빨강+초록처럼 색을 합성합니다. `DialogDemo`는 색 버튼 하나를 누를 때마다 지역 변수 `r, g, b`를 다시 만들어 단일 색을 즉시 적용합니다. 뒤이어 확인을 누르면 대화상자만 닫히고 이미 적용된 색은 남습니다. 창을 닫기 직전에는 `windowClosing`을 받아 `dispose()`를 호출할 수 있습니다.

**확인.** 비모달 색상 대화상자를 띄운 채 부모 프레임을 클릭해 보세요. 파일 선택 대화상자가 열렸을 때의 입력 제약과 비교할 수 있습니다.

**암기 요소**

- `Dialog(owner, title, modal)`의 `false`는 비모달입니다.
- 표시 `setVisible(true)`, 창 자원 해제 `dispose()`.
- 버튼 명령 문자열은 `equals`로 비교합니다.

## 2. FileDialog와 선택·취소 · p.51–55

`FileDialog`는 `Dialog`의 하위 타입으로 운영체제의 파일 선택 창을 사용합니다. `FileDialog.LOAD`는 열 파일, `SAVE`는 저장 위치를 고르게 합니다. 생성자에서 모드를 생략하면 열기 모드입니다. 파일을 실제로 읽거나 쓰는 일은 선택 결과를 받은 코드가 수행합니다.

| 메서드 | 읽거나 지정하는 값 |
|---|---|
| `getDirectory()`·`setDirectory(dir)` | 대화상자의 디렉터리 |
| `getFile()`·`setFile(file)` | 파일명. 사용자가 취소할 경우 `getFile()`은 `null`입니다. |
| `getMode()`·`setMode(mode)` | `LOAD` 또는 `SAVE` |
| `getFilenameFilter()`·`setFilenameFilter(filter)` | 파일명 필터. 실제 표시 방식은 시스템에 따라 달라질 수 있습니다. |
| `addNotify()`·`paramString()` | 화면 자원 연결 및 상태 문자열입니다. |

**[`FDialogDemo.java`](./lecture-code/FDialogDemo.java)** — 실행할 때 파일 열기 대화상자가 나옵니다. 이미지를 고르면 창에 표시되고, 취소하면 이미지를 그리지 않습니다.

<details>
<summary>FDialogDemo 핵심 코드</summary>

```java
// 열기용 운영체제 파일 대화상자를 준비한다.
FileDialog fDlg = new FileDialog(this, "이미지파일",  FileDialog.LOAD);
// …
// 취소 시 파일명이 null이므로 경로를 결합하지 않는다.
if (fDlg.getFile() != null) {
// …
// 파일을 선택했을 때 얻은 이미지만 화면에 그린다.
if (img != null) g.drawImage(img, 100, 100,this);
```

</details>

`setVisible(true)`로 모달 파일 창을 열면 사용자가 선택하거나 취소하고 닫을 때까지 기다립니다. 예제는 파일명이 있을 때만 `getDirectory()`와 합쳐 경로를 만들고 `Toolkit`으로 이미지를 읽습니다. 이후 창의 `paint`가 현재 이미지가 있을 때만 그립니다.

**확인.** 같은 예제를 두 번 실행해 각각 파일 선택과 취소를 해 보세요. 취소 쪽은 이미지 없는 프레임이 표시됩니다.

**암기 요소**

- `new FileDialog(owner, title, FileDialog.LOAD)`.
- 표시 → `getFile()`이 `null`인지 검사 → `getDirectory()`와 합쳐 사용.

## 3. Scrollbar와 조정 이벤트 · p.56–59

`Scrollbar`는 연속 범위에서 정수 값을 선택하게 합니다. 방향은 `HORIZONTAL` 또는 `VERTICAL`입니다. 다섯 인자를 받는 생성자는 방향, 초기값, 손잡이가 차지하는 표시량, 최솟값, 최댓값을 받습니다. 슬라이드의 네 인자 표기 대신 실행 코드의 다섯 인자를 사용합니다.

```java
Scrollbar red = new Scrollbar(Scrollbar.HORIZONTAL, 50, 1, 0, 256);
// 표시량이 1이므로 실제 선택 범위는 0~255입니다.
red.setBlockIncrement(30);
```

`getValue()`와 `setValue(int)`로 값을 읽고 설정합니다. `setUnitIncrement`는 화살표 같은 작은 조작의 폭, `setBlockIncrement`는 트랙 클릭 같은 큰 조작의 폭입니다. 핸들을 끌 때는 보통 `TRACK`으로 처리합니다.

**[`ScrollBarDemo.java`](./lecture-code/ScrollBarDemo.java)** — RGB 스크롤바 하나를 움직일 때 세 값을 모두 읽어 배경색과 숫자 레이블을 갱신합니다.

<details>
<summary>ScrollBarDemo 핵심 코드</summary>

```java
// 표시량 1과 최댓값 256을 주어 실제 색 값은 0~255가 된다.
p.add(rScr = new Scrollbar(Scrollbar.HORIZONTAL,  50, 1, 0, 256));
// …
// 값 변화 콜백을 등록한다. 초록과 파랑에도 같은 객체를 등록한다.
rScr.addAdjustmentListener(this);
// …
// 어느 스크롤바에서 이벤트가 왔든 세 채널을 함께 읽는다.
int r = rScr.getValue();
```

</details>

예제의 `GridLayout(2, 3, 5, 0)`은 첫 줄에 채널 이름, 다음 줄에 세 스크롤바를 놓습니다. `adjustmentValueChanged`에서 `UNIT_INCREMENT`·`UNIT_DECREMENT`·`BLOCK_INCREMENT`·`BLOCK_DECREMENT`·`TRACK`을 확인한 뒤 세 채널의 현재 값을 같이 읽습니다. 새 색을 배경에 적용하고 레이블의 숫자도 갱신합니다.

**확인.** 빨강 스크롤바만 움직여도 코드가 초록과 파랑의 값을 같이 읽는지 확인하세요. 세 채널의 현재 조합이 새 배경색을 결정하기 때문입니다.

**암기 요소**

- `Scrollbar(orientation, value, visible, min, max)`의 실제 최댓값은 `max - visible`입니다.
- `addAdjustmentListener(...)` → `adjustmentValueChanged(AdjustmentEvent e)`.
- 화살표는 `UNIT`, 블록 단위 조작은 `BLOCK`, 손잡이 이동은 `TRACK`입니다.
