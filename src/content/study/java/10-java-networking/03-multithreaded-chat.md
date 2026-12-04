---
title: '10.3 멀티스레드 채팅'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.22–31 · 연결 대기와 참가자별 읽기를 나누고, 한 줄의 메시지가 송신·중계·수신되는 과정을 추적한다.'
updatedAt: '2026-12-04T15:16:00+09:00'
tags: ['Java', 'TCP', '스레드', '채팅', 'UTF-8']
---

강의자료 `Chapter 10 · Java Networking` p.22–31 해설입니다. 이 예제에서는 여러 클라이언트가 같은 대기방에 접속합니다. 서버는 한 참가자의 메시지를 읽고 같은 방의 참가자 전체에 보냅니다. 콘솔에 입력할 때와 서버가 보낸 메시지를 기다릴 때가 서로 겹칠 수 있으므로 클라이언트에서도 실행 흐름을 나눕니다.

## 1. 서버와 클라이언트의 역할 · p.22–23

강의의 `ChatManager`는 포트에서 새 연결을 기다리고, `ChatRoomManager`는 참가자를 방에 연결합니다. `ChatRoom`은 방의 참가자들을 관리하고, 접속 한 건마다 만들어지는 `Chatter`는 그 연결에서 메시지를 받습니다. 실행용 예제는 대기방 하나를 `ChatServer`의 `main`에서 만들어 사용합니다.

| 실행 흐름 | 기다리는 대상 | 값이 들어오면 |
|---|---|---|
| 서버 메인 | `accept()`에서 새 접속 | 새 `Chatter` 작업을 스레드에서 시작 |
| 서버의 참가자별 작업 | 해당 소켓의 `readLine()` | 대기방 전체에 그 줄을 전송 |
| 클라이언트 메인 | 서버 소켓의 `readLine()` | 콘솔에 받은 줄 표시 |
| 클라이언트의 키보드 스레드 | 콘솔의 `readLine()` | 서버 소켓으로 줄 하나 전송 |

**확인.** 참가자 A가 아무것도 입력하지 않아 A의 서버 작업이 기다리는 동안, 서버 메인은 다음 접속을 받을 수 있습니다. 읽기와 접속 대기가 별도의 스레드에서 이루어집니다.

**암기 요소**

- 연결 대기는 `accept()`, 메시지 대기는 연결된 소켓의 `readLine()`입니다.
- 연결마다 소켓과 읽기 작업이 하나씩 생기며 대기방은 한 개를 공유합니다.

## 2. 참가자를 등록하고 받은 줄 중계하기 · p.24–29

**[`ChatServer.java`](./lecture-code/ChatServer.java)** — 새 소켓마다 `Chatter`를 실행하고 참가자의 출력 스트림을 대기방에 등록합니다. 입력에서 받은 문자열을 현재 방에 등록된 출력 스트림들에 씁니다.

<details>
<summary>ChatServer의 연결과 브로드캐스트 코드</summary>

```java
Socket socket = server.accept();
new Thread(new Chatter(socket, room)).start();
// … ChatRoom.broadcast …
for (PrintWriter member : members) {
    member.println(message);
}
```

</details>

`InputStreamReader`와 `PrintWriter`는 UTF-8을 사용합니다. 송신자가 `println`으로 보낸 데이터에 줄 끝이 붙고, `BufferedReader.readLine()`은 그 줄 끝을 제외한 내용을 돌려줍니다. 출력 스트림을 만들 때 자동 플러시를 켰으므로 `println`이 호출되면 버퍼의 출력도 전달합니다. 방의 참가자 목록은 `CopyOnWriteArrayList`라서 새 참가자가 추가되거나 제거되는 동안에도 진행 중인 순회는 시작할 때의 목록을 기준으로 돌 수 있습니다.

<details>
<summary>Chatter의 등록과 연결 종료 코드</summary>

```java
room.join(output);
try {
    String message;
    while ((message = input.readLine()) != null) {
        room.broadcast(message);
    }
} finally {
    room.leave(output);
}
```

</details>

**확인.** A가 보낸 한 줄은 A의 콘솔에도 돌아옵니다. 서버가 방의 출력 스트림을 순회할 때 A도 그 방에 등록되어 있기 때문입니다. 다음 줄을 더 읽을 수 없으면 `readLine()`이 `null`을 돌려주고, `finally`에서 참가자가 빠집니다.

**암기 요소**

- 순서는 등록 → 한 줄 읽기 → 전원에게 전송 → 입력 끝에서 등록 해제입니다.
- 송신한 쪽도 참가자 목록에 포함됩니다.
- `readLine()`에서 빈 줄은 `""`, EOF는 `null`입니다.

## 3. 송신과 수신을 나누고 종료하기 · p.30–31

**[`ChatClient.java`](./lecture-code/ChatClient.java)** — 키보드 입력은 별도 스레드에서 서버로 보내고, 메인 스레드는 서버에서 도착한 메시지를 콘솔에 표시합니다. 키보드를 건드리지 않고 있어도 다른 참가자의 메시지가 보이는 이유입니다.

<details>
<summary>ChatClient의 스레드 시작과 수신 코드</summary>

```java
Thread writer = new Thread(() -> sendMessages(socket, output), "chat-keyboard");
writer.setDaemon(true);
writer.start();
String message;
while ((message = input.readLine()) != null) {
    System.out.println(message);
}
```

</details>

입력 스레드는 `/quit`를 입력하거나 키보드 입력이 끝나면 송신 반복을 빠져나옵니다. `/quit`는 콘솔 명령으로 사용하므로 다른 참가자에게 전달되지 않습니다. `shutdownOutput()`으로 이 방향의 보내기를 끝내면 서버가 클라이언트 쪽 입력의 EOF를 확인할 수 있습니다. 서버는 참가자를 제거하고 소켓을 닫습니다. 클라이언트 메인도 수신 EOF에서 소켓을 정리합니다.

<details>
<summary>ChatClient의 송신 반복과 종료 코드</summary>

```java
while ((message = keyboard.readLine()) != null && !message.equals("/quit")) {
    output.println(message);
    if (output.checkError()) {
        break;
    }
}
// … finally에서 서버에 송신 종료를 알린다.
socket.shutdownOutput();
```

</details>

7.3에서 본 데몬 스레드 규칙도 적용됩니다. 서버가 먼저 연결을 닫아 클라이언트 메인 스레드가 끝나면, 키보드 입력을 기다리는 데몬 스레드만으로 클라이언트 JVM이 유지되지 않습니다.

**확인.** A만 `/quit`를 입력하면 A의 연결이 닫히고 B는 채팅을 계속할 수 있습니다. 서버의 연결 대기와 B의 참가자별 읽기는 다른 실행 흐름이기 때문입니다.

**암기 요소**

- `start()`를 부르면 송신 작업을 별도 스레드에서 실행합니다.
- `shutdownOutput()`은 소켓의 송신 방향을 끝냅니다. 남은 메시지는 수신 쪽에서 계속 읽을 수 있습니다.
- 데몬 설정은 `start()` 전에 합니다.

## 4. 콘솔 세 개로 메시지 흐름 확인 · p.22–23, 29–31

코드를 컴파일한 폴더에서 콘솔 하나로 `java ChatServer`를 시작합니다. 대기 주소와 기본 포트 `5001`이 나오면, 같은 폴더에 콘솔 두 개를 더 열고 각각 `java ChatClient`를 실행합니다. 두 클라이언트가 연결된 뒤 A에 `안녕하세요`, B에 `답장입니다`를 입력합니다.

| 입력 | A 콘솔에 도착 | B 콘솔에 도착 |
|---|---|---|
| A가 `안녕하세요` 입력 | `안녕하세요` | `안녕하세요` |
| B가 `답장입니다` 입력 | `답장입니다` | `답장입니다` |
| A가 `/quit` 입력 | A의 연결 종료 | 채팅 계속 |

터미널 또는 Eclipse 콘솔의 문자 인코딩은 UTF-8을 사용합니다. Eclipse에서는 `Display Selected Console`로 실행 중인 클라이언트 콘솔을 선택할 수 있습니다. 실습이 끝나면 각 클라이언트에 `/quit`를 입력하고 서버 콘솔에서 `Ctrl+C`를 누릅니다.

**확인.** A가 한 줄을 보내는 경로는 A의 키보드 스레드 → A의 TCP 연결 → 서버의 A 담당 작업 → 방의 브로드캐스트 → A와 B의 수신 흐름입니다.

**암기 요소**

- 이 채팅의 메시지 단위는 줄바꿈으로 구분한 한 줄입니다.
- TCP 연결은 참가자별로 하나씩이고, 브로드캐스트는 서버가 방 참가자별로 다시 보냅니다.
