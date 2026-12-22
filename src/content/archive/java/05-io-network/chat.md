---
title: "멀티스레드 채팅 서버"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 03"
summary: "여러 클라이언트가 동시에 접속하는 채팅 프로그램의 구조를 정의하고, 접속마다 스레드를 두고 목록을 보호하는 이유를 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "네트워크", "스레드", "synchronized"]
---

**채팅 서버**는 한 클라이언트가 보낸 메시지를 접속한 모든 클라이언트에게 전달하는 프로그램이다. 여러 사람이 언제 메시지를 보낼지 모르므로 서버는 모든 연결을 동시에 지켜봐야 한다.

이 글은 [TCP 소켓](/archive/java/05-io-network/tcp-sockets)과 [스레드](/archive/java/04-threads/start-and-run)를 결합해 채팅 서버를 만드는 방법을 설명한다. 스레드를 나누는 기준과, 여러 스레드가 함께 쓰는 데이터를 보호하는 방법이 핵심이다.

## 전체 구조

![클라이언트마다 서버에 전담 스레드가 하나씩 있고, 참가자 목록은 함께 쓴다.](./figures/chat.svg)

| 위치 | 스레드 | 하는 일 |
|---|---|---|
| 서버 | `main` | `accept()`로 새 연결을 받는다 |
| 서버 | `Member` (접속마다 하나) | 한 클라이언트의 메시지를 읽어 모두에게 전달한다 |
| 클라이언트 | `main` | 키보드 입력을 읽어 서버로 보낸다 |
| 클라이언트 | `receiver` | 서버가 보낸 메시지를 읽어 화면에 출력한다 |

메시지는 한 줄이 하나다. 보내는 쪽은 `println()`으로 줄바꿈을 붙이고, 받는 쪽은 `readLine()`으로 한 줄씩 읽는다. 접속한 뒤 처음 보내는 줄은 별명으로 약속한다.

## 접속마다 스레드를 두는 이유

`readLine()`은 메시지가 올 때까지 스레드를 멈추고 기다린다. 스레드가 하나뿐이면 한 사람의 입력을 기다리는 동안 다른 사람의 메시지도, 새로운 접속도 처리할 수 없다. 그래서 연결마다 읽기를 맡을 스레드를 따로 둔다.

```java
try (ServerSocket server = new ServerSocket(port)) {
    while (true) new Member(server.accept()).start();
}
```

`main` 스레드는 연결을 받아 `Member`에 넘기고 곧바로 다음 연결을 기다린다. `Member`는 다음 일을 한다.

```java
@Override
public void run() {
    try (socket) {
        // in, out 준비
        nickname = in.readLine();                 // 첫 줄은 별명
        if (nickname == null) return;
        enter(this);
        String line;
        while ((line = in.readLine()) != null) {
            broadcast(nickname + ": " + line);
        }
    } catch (IOException e) {
        System.out.println("연결 끊김: " + e.getMessage());
    } finally {
        leave(this);
    }
}
```

클라이언트가 연결을 닫으면 `readLine()`이 `null`을 돌려주어 반복이 끝난다. 연결이 비정상적으로 끊기면 예외가 발생한다. 어느 쪽이든 `finally`에서 목록을 정리하므로, 떠난 사람에게 계속 메시지를 보내는 일이 없다.

## 참가자 목록과 synchronized

**브로드캐스트**(broadcast)는 하나의 메시지를 모든 참가자에게 보내는 것이다. 이를 위해 서버는 참가자 목록을 가지며, 모든 `Member` 스레드가 이 목록을 함께 쓴다.

문제는 한 스레드가 목록을 훑으며 메시지를 보내는 동안 다른 스레드가 참가자를 추가하거나 지울 수 있다는 점이다. `ArrayList`는 여러 스레드가 동시에 바꾸는 상황을 고려하지 않으므로, 예외가 발생하거나 누군가에게 메시지가 빠질 수 있다.

**`synchronized` 메서드**는 한 객체에 대해 한 번에 한 스레드만 실행할 수 있는 메서드다. 목록을 사용하는 세 메서드에 모두 붙인다.

```java
private synchronized void enter(Member member) {
    members.add(member);
    broadcast(member.nickname + " 님이 들어왔습니다.");
}

private synchronized void leave(Member member) {
    if (members.remove(member)) broadcast(member.nickname + " 님이 나갔습니다.");
}

private synchronized void broadcast(String message) {
    for (Member member : members) member.send(message);
}
```

하나라도 빠지면 보호되지 않는다. 락은 `synchronized`가 붙은 메서드끼리만 서로 기다리게 하기 때문이다. `enter()` 안에서 `broadcast()`를 불러도 멈추지 않는 것은, 이미 락을 가진 스레드는 같은 락에 다시 들어갈 수 있어서다.

메시지를 보내는 순서도 함께 보장된다. 두 사람이 동시에 말해도 한 메시지가 모두에게 전달된 뒤에 다음 메시지가 나가므로, 모든 참가자가 같은 순서로 대화를 본다.

## 클라이언트의 두 스레드

클라이언트에도 기다려야 하는 곳이 둘 있다. 키보드 입력과 서버의 메시지다. 스레드가 하나면 내가 입력하는 동안 다른 사람의 메시지를 볼 수 없으므로 받는 일을 새 스레드에 맡긴다.

```java
Thread receiver = new Thread(() -> {
    try {
        String message;
        while ((message = in.readLine()) != null) System.out.println(message);
    } catch (IOException e) {
        // 소켓을 닫으면 읽기가 끝난다
    }
});
receiver.start();

String line;
while ((line = keyboard.readLine()) != null && !line.equals("/quit")) {
    out.println(line);
}
```

`out`은 `new PrintWriter(…, true)`로 만들었다. 두 번째 인자 `true`는 `println()`을 부를 때마다 자동으로 `flush()`하라는 뜻이다. 이를 빠뜨리면 메시지가 버퍼에 남아 상대에게 전달되지 않는다.

## 실행 결과

수진이 먼저 접속해 인사하고, 도윤이 접속해 대답한 뒤 수진이 나갔다. 도윤의 화면은 다음과 같다.

```text
도윤 님이 들어왔습니다.
수진: 안녕하세요
도윤: 반갑습니다
수진 님이 나갔습니다.
```

클라이언트 30개가 동시에 접속해 각자 50줄씩 보내는 시험에서도 모든 클라이언트가 1,500줄을 빠짐없이 받았다.

이 서버에는 한계도 있다. 메시지를 보내는 동안 락을 쥐고 있으므로, 한 클라이언트가 데이터를 받지 못하고 멈추면 전체 대화가 함께 멈출 수 있다. 접속자가 많은 서버에서는 참가자마다 보낼 메시지를 쌓는 큐를 두어 이 문제를 피한다.

<details>
<summary>확인 문제 · Member에 start() 대신 run()을 부르면 두 번째 접속은 어떻게 될까?</summary>

첫 번째 사람이 나갈 때까지 처리되지 않는다. `run()`을 직접 부르면 `main` 스레드가 첫 번째 사람의 메시지를 읽는 반복문에 들어가고, `accept()`로 돌아오지 못한다. 두 번째 클라이언트의 연결 자체는 운영체제가 받아 두기 때문에 접속에 성공한 것처럼 보이지만, 별명을 보내도 아무 응답이 오지 않는다.

</details>

[예제 코드 내려받기](./code/chat.zip) · 터미널에서 `java ChatServer`를 실행하고, 다른 터미널마다 `java ChatClient 별명`을 실행한다. JDK 21에서 실행해 확인했다.
