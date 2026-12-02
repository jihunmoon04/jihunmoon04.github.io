---
title: '7.2 스레드 시작·상태·우선순위'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.10–24 · Bounce와 BounceThread의 호출 위치를 비교하고 스레드의 상태와 실행 순서를 추적한다.'
updatedAt: '2026-12-02T21:00:00+09:00'
tags: ["Java","스레드","AWT","스케줄링"]
---

강의자료 Chapter 7 p.10–24 해설입니다. AWT 창이 공을 움직이는 중에도 버튼에 반응하려면, 그 일을 어느 스레드가 실행할지부터 정해야 합니다.

## 1. 프로세스, 스레드, 창의 응답 · p.10–13

**멀티태스킹**은 여러 작업이나 프로그램이 동시에 진행되는 것처럼 보이게 하는 실행 방식입니다. 협력적 방식에서는 실행 중인 작업이 제어권을 내놓을 때 다른 작업이 실행됩니다. 선점 방식에서는 운영체제가 실행 기회를 나눕니다. **프로세스**는 실행 중인 프로그램의 단위이고, **스레드**는 그 안에서 코드를 실행하는 흐름입니다. 같은 프로세스의 스레드들은 창과 같은 객체를 공유할 수 있습니다. 서로 다른 프로세스는 각각의 주소 공간을 가집니다.

한 코어에서도 번갈아 실행하면 둘 이상의 작업이 겹쳐 진행될 수 있습니다. 예를 들어 브라우저가 파일을 받는 동안 새 창을 띄울 수 있습니다. JVM의 가비지 컬렉션에서도 런타임이 백그라운드 작업 스레드를 사용할 수 있습니다.

`Bounce`는 `Start` 버튼이 들어오면 AWT 이벤트 처리 스레드에서 바로 공을 만들고 이동 메서드를 실행합니다. 이동할 때 공의 현재 좌표에 그린 뒤 다음 위치를 계산하고, 끝에 닿으면 이동량의 부호를 바꿉니다. 이동 루프와 잠깐의 대기가 끝나야 같은 스레드가 큐의 다음 버튼 이벤트를 처리합니다.

**[`Bounce.java`](./lecture-code/Bounce.java)** — Start의 콜백에서 공 이동을 직접 실행합니다. 반복이 끝나기 전까지 같은 AWT 이벤트 처리 스레드가 Close 이벤트를 처리하기 어렵습니다.

<details>
<summary>Bounce 핵심 코드</summary>

```java
// 일반 메서드 호출이므로 Start를 받은 이벤트 처리 스레드가 이동을 끝까지 실행한다.
new Ball(canvas, Color.BLACK).bounce();
// …
// 호출한 스레드가 5ms를 기준으로 잠든다. 이 예제에서는 이벤트 처리 스레드다.
Thread.sleep(5);
```

</details>

**[`WindowDestroyer.java`](./lecture-code/WindowDestroyer.java)** — 창 닫기 이벤트로 GUI 실습을 종료하는 보조 클래스입니다. 공통 종료 코드가 실행되는 지점을 확인할 수 있습니다.

<details>
<summary>WindowDestroyer 핵심 코드</summary>

```java
// 닫기 요청을 받아 GUI부터 실행 중인 JVM까지 정리하는 이 실습의 진입점이다.
public void windowClosing(WindowEvent e) {
// 창을 닫을 때 이 실습의 JVM을 명시적으로 종료한다.
System.exit(0);
```

</details>

**확인.** `Bounce`에서 Start를 누르고 곧바로 Close를 눌러 보세요. 공 이동을 끝마칠 때까지 버튼 처리에 지연이 생깁니다.

**암기 요소**

- 프로세스가 실행 자원을 가지고, 같은 프로세스에서 여러 스레드가 코드를 실행하며 객체를 공유할 수 있습니다.
- 보통 메서드는 **호출한 스레드**에서 실행됩니다.

## 2. start와 run이 실행되는 위치 · p.14–16

`Thread`를 상속해 `run()`을 재정의하면 새 실행 흐름이 해야 할 일을 지정할 수 있습니다. `new Ball(...)`이 실행되면 객체와 초기 상태를 만들고, `start()`를 호출하면 JVM이 별도의 스레드에서 `run()`을 실행할 수 있게 합니다. 같은 객체의 `run()`을 직접 부르면 호출한 스레드에서 일반 메서드처럼 처리합니다.

```java
// AWT가 버튼을 처리하는 쪽에서 실행합니다.
new Ball(canvas, Color.BLACK).start();

// 새 Ball 스레드에서 실행할 본문입니다.
@Override
public void run() {
    motion.bounce();
}
```

**[`BounceThread.java`](./lecture-code/BounceThread.java)** — 같은 공 이동을 `Thread`에서 실행합니다. Start를 여러 번 누르면 공이 각각 움직이고 창의 이벤트 처리도 계속됩니다.

<details>
<summary>BounceThread 핵심 코드</summary>

```java
// 새 실행 흐름을 시작하고 현재 콜백은 이동 완료를 기다리지 않는다.
new Ball(canvas, Color.BLACK).start();
// …
// 새 공 스레드에서 호출하는 진입 메서드다.
public void run() {
```

</details>

`Bounce`와 `BounceThread`가 같은 공 이동을 호출하는 점을 비교해 보세요. 일을 바꾼 것이 아니라 **그 일을 하는 스레드**를 바꿨습니다. 새 공을 만들 때마다 새 객체를 시작하므로 공마다 실행 흐름을 따로 가질 수 있습니다. 시작했던 `Thread` 객체를 다시 `start()`하는 것은 허용되지 않습니다.

**확인.** `start()` 대신 `run()`을 직접 호출하면 공을 움직이는 동안 Start 콜백이 아직 실행 중이므로, 버튼 반응은 다시 `Bounce`처럼 바뀝니다.

**암기 요소**

- `new Thread...` → `start()` → 새 스레드에서 `run()`.
- 같은 객체에 `start()`는 한 번만 호출합니다. `run()` 직접 호출은 현재 스레드에서 실행합니다.

## 3. 스레드 상태와 이미지 이동 · p.17–22

강의의 상태 그림은 `new → runnable → dead`를 기본 경로로 두고, 중간에 잠들거나 기다렸다가 실행 후보로 돌아오는 흐름을 보여줍니다. Java의 `Thread.State`에서는 대기 종류가 더 세분됩니다.

| Java 상태 | 예 |
|---|---|
| `NEW` | 객체가 만들어졌지만 시작 전 |
| `RUNNABLE` | 실행 중이거나 CPU에서 실행할 기회를 기다리는 상태 |
| `BLOCKED` | `synchronized` 진입에 필요한 모니터를 기다림 |
| `WAITING` | 시간 제한 없이 `wait()` 등에서 기다림 |
| `TIMED_WAITING` | `sleep(30)` 등으로 대기 시간을 정함 |
| `TERMINATED` | `run()`이 반환되거나 예외로 끝남 |

`sleep`으로 기다린 시간이 지나면 실행 후보가 되며 즉시 실행이 보장되지는 않습니다. `wait`로 기다리는 경우 같은 모니터의 `notify` 등으로 깨울 수 있고, 다시 진행하려면 모니터를 재획득해야 합니다. 입출력 대기는 강의 그림의 넓은 *blocked* 범주에 해당하며, Java의 `BLOCKED`는 모니터 대기에 쓰는 이름입니다. `isAlive()`는 시작한 뒤 종료되기 전까지 참이고, `yield()`는 실행 기회를 양보할 수 있다는 힌트입니다. 슬라이드의 `suspend`·`resume`·`stop`은 예전 API이므로 이 실습은 `run` 종료와 인터럽트로 흐름을 설명합니다.

**[`thPgwinCha.java`](./lecture-code/thPgwinCha.java)** — 펭귄과 자동차 이미지를 별도 스레드로 이동합니다. 하나의 창에 그리되 각 객체의 x 위치는 따로 갱신합니다.

<details>
<summary>thPgwinCha 핵심 코드</summary>

```java
// 버튼 이벤트는 AWT에서 처리하고 실제 이동은 새 스레드에 맡긴다.
case "펭귄" -> new thIdong(cvas, "/pgwin.gif", 0).start();
// …
// AWT가 새로 그릴 때 객체의 현재 위치를 사용한다.
g.drawImage(sprite.img, sprite.x, sprite.y, this);
// …
// 현재 이동 스레드를 약 0.03초 동안 대기 상태로 둔다.
Thread.sleep(30); // 슬라이드 주석의 0.03초
```

</details>

펭귄과 자동차는 같은 Canvas를 사용하되 `y = 30 + 100 * n`을 사용해 다른 줄에 놓입니다. 이동 스레드는 자신의 x를 바꾸고 벽에서 이동 방향을 뒤집습니다. 이어 `repaint()`를 요청해 AWT에서 현재 위치를 그립니다. 실행용 소스는 직접 만든 펭귄과 자동차 GIF 두 개를 클래스패스에서 읽습니다. ZIP을 푼 폴더에서 `javac -encoding UTF-8 *.java` 후 `java thPgwinCha`를 실행하면 GIF도 같은 클래스패스에 있습니다. 강의의 `sleep(3)`은 3ms이고, 실행용 파일은 옆의 0.03초 설명을 따라 30ms를 사용합니다.

**확인.** 이동 스레드가 잠들어 있을 때 새 자동차 요청을 할 수 있는지 확인하세요. 현재 대기는 이동 스레드에만 적용됩니다.

**암기 요소**

- `Thread.sleep(ms)`는 현재 실행 중인 스레드만 `TIMED_WAITING`으로 보낼 수 있습니다.
- `isAlive()`는 시작 이후 종료 이전이면 대기 중에도 참입니다.
- `run()` 종료 → `TERMINATED`.

## 4. 우선순위와 실행 순서 · p.23–24

스레드 우선순위는 실행할 수 있는 스레드 중 누가 실행 기회를 받을지에 영향을 줄 수 있습니다. 방금 시작한 스레드의 우선순위는 기본적으로 생성한 스레드에서 물려받습니다. 값을 바꾸려면 `setPriority`를 사용합니다. 강의는 높은 우선순위의 준비된 스레드가 실행을 유지하다가 양보·대기·종료하거나 더 높은 우선순위가 준비될 때 전환되는 모형을 제시합니다. 실제 스케줄링은 JVM과 운영체제에도 의존합니다.

**[`BouncePriority.java`](./lecture-code/BouncePriority.java)** — `BounceThread`에서 공을 만드는 메서드를 재정의해 기본 우선순위 5를 지정한 다음 시작합니다.

<details>
<summary>BouncePriority 핵심 코드</summary>

```java
// 실행을 시작하기 전에 기본 우선순위 5를 지정한다.
b.setPriority(Thread.NORM_PRIORITY);
// 스레드의 시작과 우선순위 설정은 별개의 호출이다.
b.start();
```

</details>

**[`thSunWi.java`](./lecture-code/thSunWi.java)** — `thPgwinCha`를 확장해 펭귄에는 5, 자동차에는 7을 지정합니다. 이 숫자만으로 움직임의 선후나 이동 횟수를 예측할 수는 없습니다.

<details>
<summary>thSunWi 핵심 코드</summary>

```java
// 펭귄은 기본 우선순위 5를 받는다.
pgwin.setPriority(Thread.NORM_PRIORITY);
// …
// 자동차는 기본값보다 2 높은 7을 받는다.
cha.setPriority(Thread.NORM_PRIORITY + 2);
```

</details>

자동차가 우선순위 7이어도 `sleep` 중이면 바로 실행할 수 없습니다. 펭귄이 5여도 그때는 펭귄이 진행할 수 있습니다. 두 스레드가 모두 실행 후보인 순간에도 우선순위 7 대 5를 실행 속도 비율처럼 계산할 수는 없습니다.

**확인.** 펭귄과 자동차 버튼을 순서대로 눌러 보세요. 우선순위를 지정했더라도 어느 쪽이 먼저 벽에 닿는다는 절대 조건은 없습니다.

**암기 요소**

- `MIN_PRIORITY = 1`, `NORM_PRIORITY = 5`, `MAX_PRIORITY = 10`.
- 우선순위는 실행 후보 사이에서 작용할 수 있으며 실행 순서나 처리량을 보장하지 않습니다.
