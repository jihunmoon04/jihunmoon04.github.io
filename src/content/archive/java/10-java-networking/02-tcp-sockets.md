---
title: '10.2 포트와 TCP 소켓'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.14–21 · ServerSocket과 연결된 Socket의 역할을 나누고, 정수 1~10의 전송 흐름을 추적한다.'
updatedAt: '2026-12-04T15:15:00+09:00'
tags: ['Java', 'TCP', '포트', 'ServerSocket', 'Socket']
---

강의자료 `Chapter 10 · Java Networking` p.14–21 해설입니다. 서버가 접속을 받을 포트를 열고, 그 포트로 연결한 클라이언트에 정수 1부터 10까지 보냅니다. 9.4에서 파일에 사용한 `writeInt`와 `readInt`를 그대로 소켓의 출력·입력 스트림에 연결합니다.

## 1. 포트로 접속할 프로그램 구분 · p.14–16

같은 호스트에서 여러 프로그램이 네트워크를 쓸 수 있습니다. 클라이언트는 서버의 IP 주소와 함께 포트를 지정합니다. 이 예제는 주소 `127.0.0.1`과 포트 `5000`을 사용합니다. 클라이언트 쪽에도 로컬 포트가 있으며 이 코드에서는 연결할 때 운영체제가 정합니다. `Socket`은 연결의 한쪽 끝을 나타내고, 프로그램은 그 소켓의 스트림으로 읽고 씁니다.

| 대상으로 지정할 값 | TCP 실습의 값 | 역할 |
|---|---|---|
| 주소 | `127.0.0.1` | 같은 PC로 연결 |
| 서버 포트 | `5000` | 서버가 열어 둔 연결 대기 위치 |
| 클라이언트 로컬 포트 | 운영체제가 할당 | 접속한 쪽의 연결 끝점 |

**확인.** 클라이언트에서 서버 주소를 바르게 적고 서버가 열지 않은 포트를 지정하면 이 예제 서버와 연결되지 않습니다. 주소와 포트가 모두 일치해야 합니다.

**암기 요소**

- 서버는 포트를 열어 대기하고, 클라이언트는 서버의 주소와 포트를 사용해 연결합니다.
- `Socket`에는 상대에게 보내는 출력과 상대가 보낸 내용을 받는 입력이 있습니다.

## 2. ServerSocket으로 연결 받고 보내기 · p.17–20

`ServerSocket.accept()`는 접속을 기다리고 연결이 들어오면 해당 클라이언트의 `Socket`을 반환합니다. 서버는 반환받은 소켓에서 출력 스트림을 꺼내 정수 열 개를 씁니다. 한 연결에 대한 작업이 끝나면 연결된 소켓을 닫고, `while`의 다음 반복에서 같은 `ServerSocket`으로 다시 대기합니다.

**[`ServerSide.java`](./lecture-code/ServerSide.java)** — 접속할 때마다 `writeInt`를 열 번 호출합니다. 서버 기본 포트는 `5000`이고 시작 시 실제 대기 주소와 포트를 출력합니다.

<details>
<summary>ServerSide 핵심 코드</summary>

```java
while (true) {
    // 대기용 서버 소켓에서 이 접속에 사용할 소켓을 받는다.
    Socket client = server.accept();
    try (client; DataOutputStream output = new DataOutputStream(client.getOutputStream())) {
        for (int value = 1; value <= 10; value++) {
            output.writeInt(value);
        }
    } catch (IOException e) {
        System.err.println("전송 실패: " + e.getMessage());
    }
}
```

</details>

한 클라이언트에 대한 전송과 다음 연결의 수락이 같은 실행 흐름에 있습니다. 전송 블록을 벗어나야 다음 `accept()`를 실행합니다. 다음 기사에서는 연결마다 별도 스레드를 시작하여 여러 클라이언트의 읽기 작업을 함께 진행합니다.

**확인.** 첫 클라이언트에 보내기를 마친 시점에 닫히는 객체는 연결된 `Socket`입니다. 바깥 `ServerSocket`은 다음 접속을 계속 받습니다.

**암기 요소**

- `ServerSocket`은 연결 대기, `accept()`가 돌려준 `Socket`은 해당 연결의 통신에 사용합니다.
- 서버의 출력 스트림은 연결된 `Socket`에서 가져옵니다.

## 3. ClientSide로 같은 형식의 데이터 받기 · p.21

**[`ClientSide.java`](./lecture-code/ClientSide.java)** — 같은 주소와 포트로 연결한 다음 `readInt()`를 열 번 호출해 값 1~10을 출력합니다. 연결 대기와 소켓 읽기에는 각각 5초 제한을 둡니다.

<details>
<summary>ClientSide 핵심 코드</summary>

```java
client.connect(new InetSocketAddress(host, port), 5000);
client.setSoTimeout(5000);
try (DataInputStream input = new DataInputStream(client.getInputStream())) {
    for (int i = 0; i < 10; i++) {
        System.out.println("data from server " + input.readInt());
    }
}
```

</details>

| 순서 | 서버 | 클라이언트 |
|---|---|---|
| 1 | 포트 5000에서 `accept()` 대기 | `connect()` 호출 |
| 2 | 연결된 소켓에서 `writeInt(1)`부터 열 번 전송 | 연결된 소켓에서 `readInt()` 열 번 호출 |
| 3 | 현재 연결을 닫고 다음 연결 대기 | 마지막 값 10 출력 후 종료 |

코드를 컴파일한 폴더의 첫 콘솔에서 `java ServerSide`를 실행합니다. 대기 메시지가 나오면 같은 폴더의 두 번째 콘솔에서 `java ClientSide`를 실행합니다. 클라이언트에 `data from server 1`부터 `data from server 10`까지 표시됩니다. 실습이 끝나면 서버 콘솔에서 `Ctrl+C`를 누릅니다. 포트를 바꾸려면 예를 들어 `java ServerSide 5100`과 `java ClientSide 127.0.0.1 5100`을 짝지어 실행합니다.

**확인.** TCP가 전달하는 것은 순서 있는 바이트입니다. 첫 번째 `readInt()`가 값 하나를 반환할 수 있는 이유는 서버가 4바이트를 썼고 클라이언트도 4바이트를 읽기로 약속했기 때문입니다. 정수 열 개가 모두 도착하기 전에 서버가 연결을 닫으면 남은 `readInt()`는 `EOFException`으로 끝날 수 있습니다.

**암기 요소**

- `writeInt()` 열 번 ↔ `readInt()` 열 번. 값의 경계는 양쪽 코드가 정합니다.
- `connect`의 시간 제한은 연결에, `setSoTimeout`의 제한은 연결 후 소켓 읽기에 적용됩니다.
