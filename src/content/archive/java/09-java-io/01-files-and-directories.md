---
title: '9.1 파일과 디렉터리'
course: 'Java 프로그래밍'
courseSlug: 'java'
summary: 'p.2–6 · 입출력의 방향을 정하고, File 객체로 경로·존재 여부·디렉터리의 항목을 확인한다.'
updatedAt: '2026-12-04T15:10:00+09:00'
tags: ['Java', 'java.io', 'File', '디렉터리']
---

강의자료 `Chapter 9 · Input/Output with java.io` p.2–6 해설입니다. 먼저 프로그램을 기준으로 입력과 출력을 구별하고, `File` 객체로 디렉터리의 목록과 파일의 속성을 확인합니다. 뒤 기사에서는 이 경로에 문자와 바이트를 읽고 씁니다.

[Chapter 9 전체 코드 ZIP](./chapter9-lecture-code.zip)

ZIP을 풀면 Java 소스와 `data/` 샘플이 들어 있습니다. JDK 21에서 소스와 `data/`가 함께 있는 폴더를 열어 실행합니다. 강의별로 폴더를 나누면 작업 디렉터리와 상대 경로를 확인하기 쉽습니다.

```powershell
javac -encoding UTF-8 *.java
java FileDirDemo1
java FileDirDemo2
```

## 1. 입출력의 방향과 경로 · p.2–4

입력과 출력은 프로그램의 위치에서 정합니다. 디스크 파일에서 Java 프로그램으로 데이터가 들어오면 입력이고, Java 프로그램이 디스크에 기록하면 출력입니다. 프로그램이 데이터를 차례로 주고받는 통로를 스트림이라고 합니다. 같은 문서를 처리하더라도 읽기와 쓰기에는 방향이 다른 스트림을 엽니다.

| 하려는 일 | 사용 대상 | 예 |
|---|---|---|
| 파일이나 폴더의 위치 표현 | 경로 객체 | `new File("data/sample.txt")` |
| 해당 위치의 상태 확인 | `File`의 조회 메서드 | `exists()`, `isFile()` |
| 파일 내용 받기 | 입력 스트림 또는 Reader | `FileReader` |
| 파일에 내용 보내기 | 출력 스트림 또는 Writer | `FileWriter` |

`File` 객체가 만들어진 시점에는 경로에 실제 항목이 없을 수 있습니다. 예를 들어 `new File("data/missing.txt")`에 대해 `getName()`은 `missing.txt`를 반환하고, 파일이 없다면 `exists()`는 `false`입니다. 상대 경로 `data/sample.txt`에서 `data`가 의미하는 위치는 프로그램을 시작한 작업 디렉터리에 따라 달라집니다.

**확인.** `getAbsolutePath()`의 결과를 콘솔에서 확인했습니다. 파일이 실제로 있는지 알려면 어떤 호출이 더 필요할까요? `exists()`를 확인합니다.

**암기 요소**

- 입력·출력의 기준은 Java 프로그램입니다.
- `new File(...)`은 경로를 표현하고 실제 존재 여부는 `exists()`가 알려 줍니다.
- 상대 경로의 시작점은 작업 디렉터리입니다.

## 2. 디렉터리 항목 나열 · p.5

`list()`는 디렉터리 바로 아래에 있는 **항목 이름**을 문자열 배열로 반환합니다. 예를 들어 `data`를 열어 얻은 이름이 `sample.txt`라면, 실제 검사할 경로는 부모와 결합한 `data/sample.txt`입니다. 목록의 반환 순서에 의존하면 PC에 따라 출력 순서가 달라질 수 있습니다. 목록을 만들 수 없으면 `null`이므로 배열 순회 전에 확인합니다.

**[`FileDirDemo1.java`](./lecture-code/FileDirDemo1.java)** — 인자 없이 실행하면 현재 작업 디렉터리를, `java FileDirDemo1 data`로 실행하면 `data`의 항목과 종류를 출력합니다.

<details>
<summary>FileDirDemo1 핵심 코드</summary>

```java
String[] names = directory.list();
// 목록 조회에 실패하면 반복문을 실행할 배열이 없다.
if (names == null) {
    System.out.println("Could not list directory contents.");
    return;
}
for (String name : names) {
    // 부모 디렉터리와 항목 이름을 결합한다.
    File item = new File(directory, name);
    String type = item.isDirectory() ? "directory" : item.isFile() ? "file" : "unknown";
    System.out.println(name + " : " + type);
}
```

</details>

**확인.** 빈 디렉터리와 조회할 수 없는 디렉터리는 어떻게 구별할까요? 전자는 길이가 0인 배열을 반환하고, 후자는 `null`일 수 있습니다.

**암기 요소**

- `list()` → 이름 배열. `new File(parent, name)` → 각 항목의 경로.
- `isDirectory()`가 `false`인 항목이 일반 파일인지 확인할 때는 `isFile()`을 사용합니다.

## 3. 이름·경로·파일 속성 · p.6

**[`FileDirDemo2.java`](./lecture-code/FileDirDemo2.java)** — 기본 경로는 `data/sample.txt`입니다. 같은 실행을 `java FileDirDemo2 data/missing.txt`로 반복하면 경로 문자열과 실제 파일 상태의 차이가 드러납니다.

<details>
<summary>FileDirDemo2 핵심 코드</summary>

```java
File f = new File(args.length > 0 ? args[0] : "data/sample.txt");
System.out.println("getName(): " + f.getName());
System.out.println("getPath(): " + f.getPath());
System.out.println("getAbsolutePath(): " + f.getAbsolutePath());
System.out.println("getParent(): " + f.getParent());
System.out.println("exists(): " + f.exists());
```

</details>

| 확인할 정보 | 메서드 | 기본 경로에서 읽는 값 |
|---|---|---|
| 마지막 이름과 부모 | `getName()`, `getParent()` | `sample.txt`, `data` |
| 상대 경로와 절대 경로 | `getPath()`, `getAbsolutePath()` | 지정한 경로, 작업 디렉터리를 기준으로 풀어 쓴 경로 |
| 존재 여부와 종류 | `exists()`, `isFile()`, `isDirectory()` | `true`, `true`, `false` |
| 접근 여부와 크기 | `canRead()`, `canWrite()`, `length()` | 실행 환경의 접근 상태, 파일의 바이트 수 |

`lastModified()`의 단위는 밀리초입니다. `length()`가 0일 때는 빈 파일일 수도 있고 경로에 파일이 없을 수도 있으므로 `exists()` 결과도 함께 읽습니다.

**확인.** `data/sample.txt`와 `data/missing.txt`의 `getParent()`는 모두 `data`입니다. 두 경로의 파일 존재가 같다는 뜻일까요? `getParent()`는 경로 구성만 보여 주므로 `exists()`를 비교해야 합니다.

**암기 요소**

- 경로 문자열을 얻는 메서드와 실제 상태를 조회하는 메서드를 구별합니다.
- `length()`의 단위는 바이트입니다. 문자 수와 비교하려면 인코딩도 고려합니다.
