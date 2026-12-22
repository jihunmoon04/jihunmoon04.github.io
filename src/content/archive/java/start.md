---
title: "Java 학습 가이드"
course: "Java 프로그래밍"
courseSlug: "java"
week: "NOTE 00"
summary: "Java 아카이브의 여섯 단원이 다루는 내용과 읽는 순서, 예제 코드를 실행하는 방법을 안내한다."
updatedAt: 2026-12-22
tags: ["Java"]
---

이 아카이브는 Java 과목에서 배운 내용 가운데 **자주 헷갈리는 개념과 다시 찾아볼 만한 개념**을 골라 정리한 학습 노트다. 문법 전체를 나열하지 않고, 글마다 개념 하나를 정의한 뒤 동작과 주의할 점을 설명한다.

이 글은 단원의 구성과 읽는 순서를 안내한다.

## 단원 구성

### 1. 언어의 기초

식의 값, 실행 순서, 비교와 복사처럼 이후 모든 단원에서 쓰는 규칙이다.

- [형변환: 식의 타입과 계산 순서](/archive/java/01-basics/type-conversion)
- [제어 흐름: switch와 라벨 break·continue](/archive/java/01-basics/control-flow)
- [문자열과 배열: 비교와 복사](/archive/java/01-basics/strings-and-arrays)

### 2. 객체

객체를 만들고, 가리키고, 여러 종류를 함께 다루는 방법이다.

- [참조: 객체 대입과 인자 전달](/archive/java/02-objects/references)
- [생성자와 this, static](/archive/java/02-objects/constructors)
- [상속과 다형성: 선언 타입과 실제 객체 구분하기](/archive/java/02-objects/inheritance-and-polymorphism)
- [접근 제어와 인터페이스: 클래스가 공개하는 것](/archive/java/02-objects/interfaces-and-access)

### 3. AWT 창과 이벤트

창에 그림을 그리고, 버튼을 배치하고, 입력에 반응하는 방법이다.

- [창과 paint(): 화면을 그리는 방식](/archive/java/03-awt/frame-and-paint)
- [레이아웃: 컴포넌트의 위치와 크기](/archive/java/03-awt/layouts)
- [이벤트와 리스너: 버튼과 키 입력 처리](/archive/java/03-awt/events)

### 4. 예외와 스레드

실행이 순서대로 진행되지 않는 두 경우를 다룬다.

- [예외 처리: 예외가 전파되는 경로](/archive/java/04-threads/exceptions)
- [스레드: start()와 run()의 차이와 상태 변화](/archive/java/04-threads/start-and-run)

### 5. 입출력과 통신

파일과 네트워크로 데이터를 주고받는 방법이다.

- [입출력 스트림과 버퍼](/archive/java/05-io-network/streams)
- [TCP 소켓: 두 프로그램이 데이터를 주고받는 과정](/archive/java/05-io-network/tcp-sockets)
- [멀티스레드 채팅 서버](/archive/java/05-io-network/chat)

### 6. 자료구조와 정렬

원소를 저장하고 정렬하는 방법과 그 비용이다.

- [Vector와 연결 리스트: 저장 방식에 따른 차이](/archive/java/06-data-structures/vector-and-linked-list)
- [삽입 정렬과 셸 정렬](/archive/java/06-data-structures/insertion-and-shell-sort)

## 읽는 순서

처음 읽는다면 단원 순서를 따른다. 필요한 주제만 찾아 읽을 때는 먼저 읽어야 하는 글이 있다.

| 읽으려는 글 | 먼저 읽을 글 |
|---|---|
| 상속과 다형성 | 참조, 생성자 |
| 이벤트와 리스너 | 접근 제어와 인터페이스 |
| 스레드 | 이벤트와 리스너 |
| TCP 소켓 | 스트림과 버퍼 |
| 멀티스레드 채팅 서버 | 스레드, TCP 소켓 |
| 연결 리스트 | 참조 |

## 예제 실행하기

글 끝의 링크에서 예제 코드를 받을 수 있다. 압축을 푼 폴더에서 다음과 같이 실행한다. JDK 21을 기준으로 작성했다.

```powershell
javac -encoding UTF-8 *.java
java 클래스이름
```

글마다 확인 문제가 하나씩 있다. 답을 펼치기 전에 결과와 그 이유를 먼저 적어 보면 이해한 부분과 놓친 부분을 구분하기 쉽다.
