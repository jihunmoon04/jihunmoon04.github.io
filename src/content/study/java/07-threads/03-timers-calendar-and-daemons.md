---
title: '7.3 타이머·Calendar·데몬 스레드'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.25–39 · 주기적 갱신과 현지 시각 계산을 분리하고, 세계 시계의 그리기와 종료 조건을 해설한다.'
updatedAt: '2026-12-02T22:00:00+09:00'
tags: ["Java","스레드","Calendar","타이머"]
---

강의자료 Chapter 7 p.25–39 해설입니다. 타이머가 **언제** 화면을 갱신할지 정하고, `Calendar`가 **어떤 시각**을 표시할지 제공합니다.

## 1. 타이머와 주기적 작업 · p.25–27

타이머는 지정한 간격을 기다린 뒤 같은 작업을 반복하는 스레드로 구현할 수 있습니다. 강의의 `Timer extends Thread`는 `run()`에서 기다리고 대상을 호출합니다. Java에서는 대상 객체가 제공하는 메서드를 호출하는 식으로 다음 작업을 연결합니다. 이 장은 직접 구현한 타이머로 대기와 호출 관계를 보여 줍니다. JDK에는 `java.util.Timer` 같은 타이머도 따로 있습니다.

**[`thTimer1.java`](./lecture-code/thTimer1.java)** — 약 1초를 기다린 뒤 AWT에 색 갱신을 맡깁니다. 초록과 빨강이 번갈아 보이고, 매 호출에서 다음 색을 기억합니다.

<details>
<summary>thTimer1 핵심 코드</summary>

```java
// 현재 타이머 스레드에서 다음 갱신 간격만큼 기다린다.
sleep(msec);
// 색 변경 작업을 AWT 이벤트 처리 스레드에 예약한다.
EventQueue.invokeLater(this::PalCho);
// …
// 다음 호출에서 반대 색을 쓰도록 상태를 뒤집는다.
pal = !pal;
```

</details>

`thTimer1`의 타이머는 `sleep(msec)`로 약 1초 기다린 뒤 `EventQueue.invokeLater(this::PalCho)`를 호출합니다. 색 변경은 AWT 이벤트 스레드에서 처리합니다. 시작 상태 `pal=false`에서는 첫 호출에 초록을 쓰고 `pal`을 반전합니다. 다음 호출에 빨강을 쓰고 다시 반전합니다. 실제로 화면에 나타나는 시점은 타이머의 대기뿐 아니라 AWT 이벤트 처리와 다시 그리기에도 영향을 받습니다.

**확인.** `java thTimer1`을 실행하고 첫 색 변경과 두 번째 색 변경을 관찰하세요. `sleep`이 색 변경보다 앞에 있으므로 첫 전환은 실행 직후가 아니라 대기가 끝난 뒤에 나옵니다.

**암기 요소**

- `run()` → `sleep(interval)` → 작업 호출 → 반복.
- `pal = !pal`은 다음 호출의 상태를 바꿉니다. `invokeLater`는 AWT에서 실행하도록 작업을 예약합니다.

## 2. Calendar에서 필드와 시점 읽기 · p.28–35

`Date`는 밀리초 단위의 한 시점을 나타내고, `Calendar`는 그 시점을 특정 시간대의 연·월·일·시 같은 값으로 풀어 읽습니다. 기본 `getInstance()`는 실행 환경의 시간대를 씁니다. 시간대를 지정한 달력은 같은 시점을 다른 현지 시각으로 표시할 수 있습니다. 시계가 계속 움직이게 하려면 타이머가 현재 시점을 반복해서 읽어야 합니다.

```java
Calendar time = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
time.clear();                                    // 이전 필드의 영향을 피한다.
time.set(2026, Calendar.NOVEMBER, 25, 18, 40);
long sameInstant = time.getTimeInMillis();
time.setTimeZone(TimeZone.getTimeZone("Asia/Seoul"));
// 11월 26일 03:40, sameInstant와 getTimeInMillis()는 여전히 같다.
```

| p.28–32 API | 쓰는 경우 |
|---|---|
| `getInstance`, `get(field)`, `set(field, value)` | 달력을 얻어 필드를 읽거나 씁니다. `set(...)`은 날짜·시각을 한 번에 지정하는 형태도 있습니다. |
| `getTime()`·`setTime(Date)`, `getTimeInMillis()`·`setTimeInMillis(...)` | 달력의 시점을 `Date` 또는 밀리초로 읽고 지정합니다. |
| `getTimeZone()`·`setTimeZone(...)` | 시점의 현지 표시 기준을 조회·변경합니다. |
| `add(field, n)`, `roll(field, n)` | `add`는 상위 필드로 자리올림이 가능하고, `roll`은 더 큰 필드를 유지하며 값을 돌립니다. |
| `before`·`after`, `equals`, `clone` | 시간 선후, 달력 설정까지 포함한 동등성, 복제에 사용합니다. |
| `getMinimum`·`getMaximum`, `getActualMinimum`·`getActualMaximum`, `getGreatestMinimum`·`getLeastMaximum` | 일반 범위와 현재 날짜에서 가능한 범위 등을 구별합니다. 2월의 실제 마지막 날짜는 해에 따라 달라집니다. |
| `clear([field])`·`isSet`, `isLenient`·`setLenient` | 필드의 설정 여부 및 범위 밖 값의 관대한 해석 여부를 다룹니다. |
| `getAvailableLocales`, `get/setFirstDayOfWeek`, `get/setMinimalDaysInFirstWeek` | 언어권 목록과 주 번호 계산 규칙을 확인하거나 정합니다. |
| `hashCode`·`toString`, `complete`·`computeFields`·`computeTime`·`internalGet` | 객체 표현 및 내부 계산과 관련된 메서드입니다. 일반 실습은 공개 조회·설정 메서드를 사용합니다. |

| p.33–35 필드 | 의미 |
|---|---|
| `YEAR`, `ERA`, `MONTH` | 연도, 기원, 월. 그레고리력에서 1월은 0이라 월을 숫자로 표시할 때 보통 1을 더합니다. |
| `DATE` 또는 `DAY_OF_MONTH`, `DAY_OF_YEAR`, `DAY_OF_WEEK` | 월 안의 날짜, 연중 날짜, 요일 |
| `DAY_OF_WEEK_IN_MONTH`, `WEEK_OF_MONTH`, `WEEK_OF_YEAR` | 그달의 몇 번째 해당 요일인지, 월·연 안의 주 번호 |
| `HOUR`, `AM_PM`, `HOUR_OF_DAY`, `MINUTE`, `SECOND` | 0~11시와 오전·오후, 0~23시, 분, 초 |
| `ZONE_OFFSET`·`DST_OFFSET` | 기본 시간대 오프셋과 일광 절약 시간 오프셋. 밀리초 단위입니다. |

슬라이드에 나온 `AM`·`PM`, `APRIL`·`AUGUST`·`DECEMBER`·`FEBRUARY`, `FRIDAY`·`TUESDAY`·`WEDNESDAY`는 필드에 들어가는 **값**의 예입니다. `UNDECIMBER`는 13월을 표현할 수 있는 달력용 값입니다. `FIELD_COUNT`, `fields`, `areFieldsSet`, `time`은 필드 개수 또는 내부 저장 상태와 관련됩니다.

**확인.** UTC의 11월 25일 18:40에서 서울 시간대로 바꾸면 시와 날짜는 26일 03:40으로 보입니다. 저장한 밀리초는 같으므로 경과한 시간은 없습니다.

**암기 요소**

- `HOUR`는 0~11, `HOUR_OF_DAY`는 0~23, 오전·오후는 `AM_PM`.
- `setTimeZone(...)`은 필드를 읽는 현지 기준을 바꾸며 같은 시점은 같은 밀리초를 갖습니다.
- 월 상수와 날짜 필드, 시간대 오프셋의 단위를 구별합니다.

## 3. 세계 시계 그리기와 데몬 종료 · p.36–39

세계 시계는 한 창에 도시 여섯 개의 Canvas를 2행×3열로 배치합니다. 각 Canvas는 어떤 일을 반복할지 지정하는 `Timed` 인터페이스를 구현하고, 자기 타이머를 시작합니다. 타이머는 기다린 뒤 `target.tick(this)`를 호출합니다. 이 줄의 `this`는 타이머 객체입니다. 반대로 생성자에서 `new Timer(this, 1000)`을 호출할 때의 `this`는 갱신 대상인 Canvas입니다.

**[`TimerTest.java`](./lecture-code/TimerTest.java)** — 도시별 Canvas 여섯 개가 각자의 타이머에서 현지 시각을 구합니다. Canvas는 시·분·초를 각 바늘의 위치로 바꿔 그립니다.

<details>
<summary>TimerTest 핵심 코드</summary>

```java
// 타이머 시작 전에 데몬으로 설정한다.
setDaemon(true);
// …
// 한 번의 대기가 끝나면 현재 타이머 스레드에서 대상 Canvas의 tick을 부른다.
target.tick(this);
// …
// 초 단위 값을 12시간 주기의 시침 각도로 변환한다.
double hourAngle = 2 * Math.PI * (time - 3 * 60 * 60) / (12 * 60 * 60);
// …
// 같은 현재 시점을 이 도시의 현지 시각 필드로 읽는다.
Calendar rightNow = Calendar.getInstance(timeZone);
```

</details>

| 동작 | 담당하는 실행 흐름 |
|---|---|
| 갱신 간격만큼 대기 | 각 도시의 Timer 스레드 |
| `tick`에서 현지 시각을 하나의 초 값으로 바꾸고 `repaint` 요청 | 같은 Timer 스레드 |
| `paint`에서 초 값을 읽어 시침·분침·초침 그리기 | AWT 이벤트 처리 스레드 |

강의는 `LOCAL`과 도시별 고정 시차로 현지 시를 보정합니다. 실행용 코드의 `Calendar.getInstance(timeZone)`은 도시의 시간대 규칙을 써 현지 값을 읽습니다. 현재 시각의 초 값은 `volatile` 필드로 보관해 AWT에서 갱신을 읽을 수 있게 합니다.

한 바퀴는 `2π`입니다. 시침의 주기는 `12 * 60 * 60`초, 분침은 `60 * 60`초, 초침은 `60`초입니다. 화면 좌표에서 각도 0은 3시 방향이라 각도 계산에서 한 바퀴의 1/4만큼 빼 12시부터 시작합니다. 바늘의 끝은 중심에 `(길이 * cos(각도), 길이 * sin(각도))`를 더한 점입니다. 초침에서 초가 0이면 위, 15이면 오른쪽입니다.

**데몬**으로 설정한 스레드는 JVM을 단독으로 유지하지 않습니다. `setDaemon(true)`는 `start()` 전에 호출합니다. 살아 있는 비데몬 스레드가 모두 끝나면 데몬 타이머의 반복이 남아 있어도 JVM이 종료됩니다. 이 장의 공통 창 닫기 리스너는 별도로 `System.exit(0)`을 부릅니다. 데몬 여부에 따른 자연 종료와 명시적인 프로그램 종료를 구별해야 합니다.

**확인.** 6개 도시 시각을 표시할 때 타이머와 `paint`가 무엇을 공유하는지 소스에서 찾아보세요. 두 실행 흐름 사이에서 넘기는 값은 현지 시간을 초 단위로 계산한 필드입니다.

**암기 요소**

- `Timed.tick(Timer t)`를 구현하고 타이머에서 `target.tick(this)`를 호출합니다.
- 각도 → `cos`·`sin` → 바늘 끝 좌표 순서입니다.
- `setDaemon(true)`는 `start()` 전. 마지막 비데몬 스레드가 끝나면 데몬만으로 JVM이 유지되지 않습니다.
