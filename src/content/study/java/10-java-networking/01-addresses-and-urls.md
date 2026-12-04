---
title: '10.1 TCP/IP·주소·URL'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.2–13 · TCP/IP의 계층별 역할을 살펴보고, 호스트 주소·URL·문서 연결을 차례로 다룬다.'
updatedAt: '2026-12-04T15:14:00+09:00'
tags: ['Java', 'TCP/IP', 'InetAddress', 'URL', 'URLConnection']
---

강의자료 `Chapter 10 · Java Networking` p.2–13 해설입니다. 이름으로 IP 주소를 찾고, URL에서 리소스의 위치를 읽고, 연결을 통해 실제 본문을 받아 옵니다. 다음 기사에서는 여기에 쓰이는 TCP 소켓을 직접 엽니다.

[Chapter 10 전체 코드 ZIP](./chapter10-lecture-code.zip)

ZIP을 푼 뒤 JDK 21에서 Java 소스와 `data/`가 있는 폴더를 작업 디렉터리로 사용합니다. 아래 명령은 외부 사이트에 접속하지 않고 세 예제를 확인합니다.

```powershell
javac -encoding UTF-8 *.java
java AddressTest localhost localhost
java urlTest
java urlConnectionTest
```

## 1. TCP/IP의 계층별 역할 · p.2–3

강의의 계층 모델은 프로그램의 데이터를 어떤 단계에서 처리하는지 보여 줍니다. 예를 들어 HTTP 서버에서 문서를 읽으면, 응용 계층의 요청을 전송 계층이 전달하고 IP가 여러 네트워크에 걸쳐 패킷의 경로를 잡습니다. 각 네트워크 구간에서는 링크와 물리 매체를 사용합니다.

| 계층 | 맡는 역할 | 예 |
|---|---|---|
| 응용 | 프로그램끼리 주고받는 요청과 응답의 의미 | HTTP 요청과 문서 |
| 전송 | 프로세스 사이에 데이터 전달 | TCP 연결과 순서 있는 바이트 전송 |
| 인터넷 | 다른 네트워크까지 패킷을 전달할 경로 선택 | IP 주소와 라우팅 |
| 네트워크 접근 | 같은 링크 안에서 프레임 전달 | Ethernet |
| 물리 | 매체를 통해 신호 전달 | 케이블에 흐르는 신호 |

**확인.** HTTP 응답이라는 뜻을 해석하는 것은 응용 계층입니다. 같은 주소로 가는 IP 패킷이 어디를 거치는지는 인터넷 계층의 역할입니다.

**암기 요소**

- HTTP는 응용 계층, TCP는 전송 계층, IP는 인터넷 계층입니다.
- TCP는 애플리케이션에 순서 있는 바이트 흐름을 제공합니다.

## 2. InetAddress로 호스트 조회 · p.4–6

`InetAddress`는 IP 주소를 표현합니다. `getLocalHost()`는 이 컴퓨터에 대해 JVM이 확인한 로컬 호스트 정보를 얻습니다. `getByName(host)`는 지정한 이름에 대응하는 주소 하나를, `getAllByName(host)`은 조회된 주소들을 배열로 반환합니다. 이름 하나가 IPv4·IPv6 등 여러 주소에 대응할 수 있습니다.

**[`AddressTest.java`](./lecture-code/AddressTest.java)** — 로컬 호스트 이름과 주소를 출력한 뒤, 기본으로 서강대 도메인에서 주소 하나를, IBM 도메인에서 조회된 주소들을 출력합니다. 조회 결과는 실행 환경에 따라 달라질 수 있습니다. `localhost localhost`를 인자로 주면 로컬 이름으로 두 메서드를 비교할 수 있습니다.

<details>
<summary>AddressTest 핵심 코드</summary>

```java
String host = args.length > 0 ? args[0] : "sogang.ac.kr";
String allAddressesHost = args.length > 1 ? args[1] : "www.ibm.com";
System.out.println(host + " : " + InetAddress.getByName(host));
for (InetAddress address : InetAddress.getAllByName(allAddressesHost)) {
    System.out.println(address);
}
```

</details>

**확인.** 주소가 세 개 조회된 이름을 `getByName`에 넘기면 주소 하나를 받습니다. 여러 주소를 순회하려면 `getAllByName`을 사용합니다.

**암기 요소**

- `getHostName()`은 호스트 이름, `getHostAddress()`는 주소 문자열을 얻습니다.
- 주소를 알아낼 수 없으면 `UnknownHostException`이 발생할 수 있습니다.

## 3. URL의 구성 요소 읽기 · p.7–11

URL은 어떤 방식으로 어느 호스트의 어떤 리소스에 접근할지 표현합니다. `http://localhost:8080/demo.html?q=1`을 `urlTest`에 넘기면 아래 값을 얻습니다. 이 예제는 URL을 구성하고 각 필드를 읽는 단계까지 실행합니다.

| 메서드 | 결과 |
|---|---|
| `getProtocol()` | `http` |
| `getHost()` | `localhost` |
| `getPort()` | `8080` |
| `getFile()` | `/demo.html?q=1` |
| `toExternalForm()` | `http://localhost:8080/demo.html?q=1` |

**[`urlTest.java`](./lecture-code/urlTest.java)** — 기본 URL의 필드를 출력합니다. 강의 예제의 `new URL(...)` 호출은 JDK 21 실습 코드에서 `URI.create(...).toURL()`로 구성합니다.

<details>
<summary>urlTest 핵심 코드</summary>

```java
URL location = URI.create(address).toURL();
System.out.println("protocol : " + location.getProtocol());
System.out.println("port : " + location.getPort());
System.out.println("host : " + location.getHost());
System.out.println("file : " + location.getFile());
System.out.println("URL " + location.toExternalForm());
```

</details>

**확인.** URL에 HTTP의 포트 번호를 적지 않으면 `getPort()`는 `-1`을 반환합니다. `getDefaultPort()`는 이 프로토콜의 기본값 `80`을 반환합니다.

**암기 요소**

- URL을 해석하는 단계와 데이터를 실제로 읽는 단계는 별도입니다.
- `getFile()`에 쿼리 문자열이 포함될 수 있습니다.

## 4. URLConnection과 본문 읽기 · p.12–13

`openConnection()`으로 연결 객체를 만들고 `getInputStream()`으로 본문의 바이트를 읽습니다. `InputStreamReader`는 바이트를 지정한 문자셋으로 디코딩합니다. 본문 길이가 알려진 경우 `getContentLengthLong()`은 바이트 수를 돌려주며, 알 수 없으면 `-1`을 반환합니다. 예제는 길이와 관계없이 `Reader`의 EOF까지 읽습니다.

**[`urlConnectionTest.java`](./lecture-code/urlConnectionTest.java)** — 기본으로 `data/sample.html`을 읽습니다. HTTP 문서를 읽으려면 첫 번째 인자로 URL을 주고, 다른 문자셋이 필요하면 두 번째 인자로 이름을 줍니다. 기본 문자셋은 UTF-8입니다.

<details>
<summary>urlConnectionTest 핵심 코드</summary>

```java
URLConnection connection = address.openConnection();
connection.setConnectTimeout(5000);
connection.setReadTimeout(5000);
try (InputStream input = connection.getInputStream();
        Reader reader = new InputStreamReader(input, charset)) {
    // … 문서 종류, 수정 시각, 길이 출력 …
    char[] buffer = new char[4096];
    int count;
    while ((count = reader.read(buffer)) != -1) {
        System.out.print(new String(buffer, 0, count));
    }
}
```

</details>

**확인.** 마지막 호출에서 배열 4,096칸 중 12칸에만 새 문자가 들어왔다면, `new String(buffer, 0, count)`는 앞 12개만 출력합니다. 이전에 배열에 남은 값은 출력하지 않습니다.

**암기 요소**

- `URLConnection` → `InputStream` → `InputStreamReader` 순서로 이어집니다.
- 문서 길이는 바이트, `Reader.read(char[])`의 성공 반환값은 읽은 문자 단위 개수입니다.
