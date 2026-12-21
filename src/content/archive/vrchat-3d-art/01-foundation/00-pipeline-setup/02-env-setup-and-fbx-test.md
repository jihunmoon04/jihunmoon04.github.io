---
title: '0.2 처음부터 설치하기: Blender · VCC · Unity & 1m 큐브 개통 테스트'
course: 'VRChat 3D 아트 & 셰이더 입문'
courseSlug: 'vrchat-3d-art'
week: '02강'
summary: 'Blender, VRChat Creator Companion(VCC), Unity 2022.3 LTS를 처음부터 설치하고, 1m 기준 큐브를 .fbx로 내보내 Unity에 정확히 안착시키는 파이프라인 개통 실습.'
updatedAt: 2026-12-02
tags: ['설치', 'VCC', 'Blender', 'Unity', 'FBX', '실습']
---

이번 강의의 목표는 단 하나입니다.  
**내 PC에 작업실을 차리고, Blender에서 만든 `1m` 큐브가 Unity 안으로 오차 없이 들어오는 것을 눈으로 확인하는 것!**  
여기서 파이프라인을 한 번 깔끔하게 뚫어두면, 1단원부터는 막힘없이 제작에만 집중할 수 있습니다.

---

## 1단계 · Blender 설치 및 기본 설정

1. **다운로드 및 설치**
   * [Blender 공식 홈페이지](https://www.blender.org/download/)에서 최신 안정 버전(또는 LTS 버전)을 내려받아 설치합니다.
2. **첫 실행 후 꼭 확인해야 할 2가지**
   * **단위(Unit) 확인**: 오른쪽 아래 속성 창에서 **Scene Properties(원뿔+구 아이콘) → Units** 를 엽니다.
     * `Unit System`: `Metric`
     * `Unit Scale`: `1.000000`
     * `Length`: `Meters`  
     *(기본값이 이미 미터법이지만, 한 번 눈으로 확인해 둡니다.)*
   * **UI 언어 권장 팁**: 블렌더는 **영어(English) UI**를 그대로 쓰는 것을 추천합니다.
     * 한국어 메뉴로 바꾸면 나중에 단축키나 셰이더/UV 용어(`Extrude`, `Bevel`, `Seam`, `Normal`, `Apply`)를 검색하거나 Unity 용어와 연결할 때 오히려 헷갈리는 경우가 많습니다. (단, 처음엔 툴팁 번역이 필요할 때만 참고하셔도 좋습니다.)

---

## 2단계 · VCC와 Unity 2022.3 LTS 설치 (순서가 중요!)

Unity를 아무 버전이나 먼저 깔면 VRChat SDK가 열리지 않습니다. **반드시 VRChat Creator Companion(VCC)이 안내하는 버전을 맞추는 순서**로 진행해야 합니다.

1. **VRChat Creator Companion(VCC) 설치**
   * [VRChat 공식 다운로드 페이지](https://vrchat.com/home/download)에서 **Creator Companion**을 내려받아 설치하고 실행합니다. (VRChat 계정 로그인 필요)
2. **Unity Hub & 권장 Unity 2022.3 LTS 설치**
   * VCC를 처음 실행하면 현재 VRChat이 공식 지원하는 **Unity 버전(예: `Unity 2022.3.22f1`)** 이 설치되어 있는지 자동으로 검사합니다.
   * 미설치 상태라면 VCC 화면의 안내 버튼을 따라 **Unity Hub**를 먼저 설치한 뒤, VCC가 지정한 정확한 **Unity 2022.3 LTS** 버전을 설치합니다.
   * Unity 설치 옵션(Add Modules) 창이 뜨면 **Android Build Support**는 지금 당장 체크하지 않아도 됩니다(PC VR / 데스크톱 월드 기준. 나중에 Quest용으로도 빌드하고 싶을 때 Unity Hub에서 추가 가능).
   * Unity Hub가 열리면 무료 **Personal 라이선스**를 활성화해 둡니다.

> **참고**: 디스크 여유 공간은 Unity + VRChat 프로젝트 + 백업 여유분까지 포함해 **최소 25~30GB 이상** 비워두는 것이 안전합니다.

---

## 3단계 · 첫 VRChat 월드 학습 프로젝트 만들기

1. VCC 왼쪽 메뉴에서 **Projects → Create New Project** 를 클릭합니다.
2. 템플릿으로 **World (Unity 2022)** 를 선택합니다.
   * *Avatar가 아니라 **World** 템플릿이어야 합니다!*
3. 프로젝트 이름을 정합니다 (예: `VRC_Atelier_Study` — 경로에 한글이나 특수문자 없이 **영문 경로** 예: `D:\UnityProjects\VRC_Atelier_Study` 추천!).
4. 프로젝트가 생성되면 **Open Project** 를 눌러 Unity를 엽니다. (첫 실행은 패키지 컴파일 때문에 2~5분 정도 걸릴 수 있습니다.)
5. Unity가 열리면 아래 `Project` 창에서 `Assets` 폴더 안에 나만의 작업 폴더를 하나 미리 만들어 둡니다.
   * 우클릭 → **Create → Folder** → 이름: `_MyAtelier`
   * 그 아래에 `Models`, `Materials`, `Textures`, `Scenes` 폴더를 만들어 두면 나중에 파일이 절대 섞이지 않습니다.

---

## 4단계 · 실습: `1m` 기준 큐브 `.fbx` 개통 테스트

이제 Blender에서 Unity로 첫 물체를 넘겨 봅시다!

### A. Blender에서 `1m × 1m × 1m` 큐브 만들기

1. Blender를 열면 화면 가운데에 기본 큐브가 있습니다. (`N` 키를 누르면 오른쪽에 `Item` 패널이 열립니다.)
2. `Dimensions`를 확인해 보면 기본 큐브는 **`2m × 2m × 2m`** 입니다.
3. 큐브를 선택한 상태에서 `S` → `0.5` → `Enter` 를 눌러 크기를 절반(`1m`)으로 줄입니다.
4. `G` → `Z` → `0.5` → `Enter` 를 눌러 큐브가 바닥(`Z = 0`) 위에 딱 올라오게 올립니다. *(오브젝트 모드에서 이동했으므로 큐브 원점(Origin)도 큐브 중심 `Z = 0.5`에 함께 있습니다.)*
5. **핵심 단계 — Apply Scale**:
   * `Item` 패널을 보면 `Dimensions`는 `1m`이지만 **`Scale`이 `(0.5, 0.5, 0.5)`** 로 되어 있습니다!
   * **`Ctrl + A`** 를 누르고 **`Scale`** (또는 `Rotation & Scale`)을 클릭합니다.
   * 이제 `Dimensions`는 `1m` 그대로이면서 **`Scale`이 `(1.000, 1.000, 1.000)`** 으로 깨끗하게 초기화된 것을 확인합니다.
6. 큐브의 이름을 오른쪽 위 Outliner에서 `Ref_Cube_1m`으로 바꿉니다.

### B. `.fbx`로 내보내기 (Export)

큐브가 선택된 상태에서 **`File → Export → FBX (.fbx)`** 를 열고 오른쪽 설정을 맞춥니다.

| 옵션 항목 | 설정값 | 이유 |
| :--- | :--- | :--- |
| **Limit to** | `Selected Objects` 체크 | 카메라나 조명이 같이 딸려가지 않게 선택 물체만 내보냄 |
| **Object Types** | `Mesh` (필요시 `Armature`) | 불필요한 빈 오브젝트 방지 |
| **Apply Scalings** | `FBX Units Scale` (또는 `FBX All`) | Blender 미터 단위를 Unity 1 unit = 1m에 정확히 맞춤 |
| **Forward / Up** | `-Z Forward` / `Y Up` (기본값) | Blender(Z-up)를 Unity(Y-up)로 자동 변환 |
| **Apply Transform** | 체크 (`!EXPERIMENTAL! Apply Transform`) | Unity Inspector의 Rotation이 `(-90, 0, 0)`으로 꺾이지 않고 `(0, 0, 0)`으로 깔끔하게 들어옴 |

저장 위치는 방금 만든 Unity 프로젝트 안의 `Assets/_MyAtelier/Models/Ref_Cube_1m.fbx` 로 지정해 내보냅니다.

### C. Unity에서 확인하기

1. Unity 창으로 돌아오면 자동으로 `.fbx`가 임포트됩니다.
2. `Assets/_MyAtelier/Models/Ref_Cube_1m`을 마우스로 드래그해 **Scene 뷰** 또는 **Hierarchy 창**에 놓습니다.
3. 오른쪽 **Inspector** 창에서 아래 3가지를 확인합니다!
   * `Position`: `(0, 0.5, 0)` (원점이 큐브 중심에 있으므로 `Y = 0.5`로 두어야 바닥 `Y = 0` 위에 놓임)
   * `Rotation`: **`(0, 0, 0)`** (`-90`이 아니라 `0`이어야 성공!)
   * `Scale`: **`(1, 1, 1)`**
4. 비교 테스트: Hierarchy 빈 곳 우클릭 → **3D Object → Cube** 를 하나 생성해 `Position (1.5, 0.5, 0)`에 놓아 봅니다.
   * Unity 기본 큐브(`1m × 1m × 1m`)와 내가 Blender에서 가져온 `Ref_Cube_1m`의 바닥 높이와 너비가 **완벽하게 똑같다면 개통 테스트 성공**입니다!

---

## 0단원 완료 체크리스트

아래 5개가 모두 통과되었다면 **1단원(블렌더 기초 원리와 마법 물약병 제작)** 으로 넘어갈 준비가 끝난 것입니다!

- [ ] Blender와 VCC, Unity 2022.3 LTS 설치가 완료되었다.
- [ ] VCC로 `World` 템플릿 프로젝트(`Built-in` 환경)를 영문 경로에 생성했다.
- [ ] Blender에서 `Ctrl + A`로 `Scale (1, 1, 1)`을 맞추는 이유를 설명할 수 있다.
- [ ] `Ref_Cube_1m.fbx`를 Unity에 넣었을 때 Inspector에서 `Rotation (0, 0, 0)`, `Scale (1, 1, 1)`이 뜬다.
- [ ] Unity 기본 `Cube`와 나란히 두었을 때 크기가 정확히 일치한다.
