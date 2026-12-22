---
title: "TCP 소켓: 두 프로그램이 데이터를 주고받는 과정"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 02"
summary: "TCP/IP와 IP 주소, 포트, 소켓을 정의하고, 서버와 클라이언트가 연결되어 데이터를 주고받는 순서를 설명한다."
updatedAt: 2026-12-22
tags: ["Java", "네트워크", "TCP", "소켓"]
---

**소켓**(socket)은 네트워크로 연결된 두 프로그램이 데이터를 주고받는 끝점이다. 연결된 소켓에서는 파일처럼 입력 스트림과 출력 스트림을 얻어 데이터를 읽고 쓴다.

이 글은 소켓을 이해하는 데 필요한 TCP/IP, IP 주소, 포트를 먼저 정의하고, 서버와 클라이언트가 연결되어 통신하는 과정을 설명한다.

## TCP/IP

**프로토콜**은 통신할 때 지켜야 하는 규칙이다. **인터넷**은 전 세계의 여러 네트워크를 연결한 네트워크이고, **TCP/IP**는 인터넷에서 데이터를 주고받는 데 쓰는 프로토콜의 묶음이다.

TCP/IP는 통신에 필요한 일을 네 계층으로 나눈다. 위 계층은 아래 계층의 기능을 이용한다.

| 계층 | 맡는 일 | 예 |
|---|---|---|
| 응용(Application) | 프로그램끼리 주고받는 데이터의 의미를 정한다 | HTTP |
| 전송(Transport) | 한 프로그램에서 다른 프로그램까지 데이터를 전달한다 | TCP, UDP |
| 인터넷(Internet) | 여러 네트워크를 거쳐 상대 컴퓨터까지 가는 경로를 찾는다 | IP |
| 네트워크 인터페이스(Network Interface) | 직접 연결된 장비까지 데이터를 보낸다 | Ethernet, Wi-Fi |

이 글에서 작성하는 프로그램은 응용 계층에 해당하고, 전송은 TCP에 맡긴다.

**TCP**(Transmission Control Protocol)는 먼저 연결을 맺은 뒤 데이터를 보내는 전송 프로토콜이다. 보낸 순서대로 도착하게 하고, 중간에 잃어버린 데이터는 다시 보낸다. 그래서 프로그램에서는 TCP 연결을 바이트가 순서대로 흐르는 [스트림](/archive/java/05-io-network/streams)으로 다룰 수 있다.

## IP 주소와 포트

데이터를 보내려면 상대 컴퓨터와 그 안의 프로그램을 모두 지정해야 한다.

- **IP 주소**는 네트워크에서 컴퓨터를 구분하는 주소다. `127.0.0.1`은 자기 자신을 뜻하는 특별한 주소로, **루프백**(loopback) 주소라고 한다.
- **포트**(port)는 한 컴퓨터 안에서 통신하는 프로그램을 구분하는 번호다. 0부터 65535까지의 정수다.

연결을 기다리는 쪽을 **서버**, 연결을 요청하는 쪽을 **클라이언트**라고 한다. 클라이언트는 서버의 IP 주소와 포트를 미리 알아야 한다. 클라이언트 자신의 포트는 연결할 때 운영체제가 비어 있는 번호로 정해 준다.

## 연결과 통신의 순서

Java에서는 두 클래스를 쓴다.

- **`ServerSocket`**은 서버가 연결 요청을 기다리는 데 쓴다. 데이터를 직접 주고받지는 않는다.
- **`Socket`**은 연결된 상대와 데이터를 주고받는 데 쓴다. 서버와 클라이언트가 하나씩 가진다.

정수를 받아 제곱을 돌려주는 서버를 예로 들면 다음과 같이 진행된다.

![단계를 골라 서버와 클라이언트가 각각 무엇을 하고 있는지 확인한다.](./figures/connection.html)

### 서버

```java
try (ServerSocket server = new ServerSocket(5000)) {
    while (true) {
        try (Socket socket = server.accept()) {
            DataInputStream in =
                    new DataInputStream(socket.getInputStream());
            DataOutputStream out =
                    new DataOutputStream(socket.getOutputStream());
            int n = in.readInt();
            out.writeInt(n * n);
        }
    }
}
```

**`accept()`**는 연결 요청이 올 때까지 기다렸다가, 연결되면 그 클라이언트와 통신할 `Socket`을 새로 만들어 돌려준다. `ServerSocket`은 그대로 남아 다음 연결을 받는다.

### 클라이언트

```java
try (Socket socket = new Socket("127.0.0.1", 5000)) {
    DataOutputStream out = new DataOutputStream(socket.getOutputStream());
    DataInputStream in = new DataInputStream(socket.getInputStream());
    out.writeInt(7);
    System.out.println("7의 제곱: " + in.readInt());
}
```

`new Socket(주소, 포트)`를 실행하면 연결을 요청한다. 그 포트에서 기다리는 서버가 없으면 `ConnectException`이 발생한다.

### 실행 결과

서버를 먼저 실행하고 클라이언트를 실행한다.

```text
클라이언트:  내 포트 56726, 서버 포트 5000
            7의 제곱: 49
서버:       접속: 127.0.0.1:56726
```

클라이언트의 포트 번호는 실행할 때마다 달라진다. 서버가 본 상대의 포트와 클라이언트가 출력한 자기 포트가 같은 것을 확인할 수 있다.

## 읽기는 데이터가 올 때까지 기다린다

`accept()`와 `readInt()`는 필요한 것이 도착할 때까지 스레드를 멈추고 기다린다. 이런 동작을 **블로킹**(blocking)이라고 한다.

그래서 두 프로그램은 보내고 받는 순서를 맞춰야 한다. 서버와 클라이언트가 **모두 `readInt()`부터 부르면** 서로 상대가 보내기를 기다리며 멈춘다. 이 예제에서는 클라이언트가 먼저 보내고 서버가 먼저 읽는다.

TCP는 바이트의 순서만 지킬 뿐 메시지의 경계를 알려 주지 않는다. 어디까지가 한 메시지인지는 응용 프로그램이 정해야 한다. 이 예제는 "정수 하나, 4바이트"로 정했고, 채팅에서는 보통 줄바꿈으로 구분한다.

<details>
<summary>확인 문제 · 서버가 192.0.2.20의 5000번 포트, 클라이언트가 192.0.2.10의 53100번 포트를 쓴다. 서버가 보내는 응답의 목적지는?</summary>

`192.0.2.10`의 53100번 포트다. 응답은 클라이언트로 돌아가므로 요청과 반대로 클라이언트의 주소와 포트가 목적지가 된다. 서버의 코드에 이 값을 적을 필요는 없다. `accept()`가 돌려준 `Socket`이 연결 상대를 알고 있다.

</details>

[예제 코드 내려받기](./code/tcp.zip) · 터미널 두 개에서 `java SquareServer`, `java SquareClient 7`을 차례로 실행한다. 서버는 `Ctrl+C`로 끝낸다. JDK 21에서 실행해 확인했다.
