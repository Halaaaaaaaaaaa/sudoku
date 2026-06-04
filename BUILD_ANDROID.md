# 안드로이드 APK 빌드 가이드

이 프로젝트의 웹 스도쿠를 **Capacitor**로 감싸 안드로이드 APK로 만드는 방법입니다.
퍼즐 생성·검증 로직이 자바스크립트(`app/static/js/sudoku-core.js`)로 포팅되어 있어
**서버 없이 완전 오프라인으로 동작**합니다.

## 1. 사전 준비물

| 도구 | 용도 | 이 PC의 상태 |
|------|------|------|
| Node.js | Capacitor CLI 실행 | 설치됨 ✔ |
| **JDK 17** | 안드로이드 빌드 | `C:\Users\TI2_User\.jdks\jbr-17.0.11` 사용 (IntelliJ JBR) ✔ |
| **Android SDK** | APK 빌드 (android-34, build-tools 34) | `%LOCALAPPDATA%\Android\Sdk` 에 cmdline-tools로 설치됨 ✔ |

> ⚠️ 이 PC의 기본 자바는 **JDK 25**라 Gradle 8.2.1과 호환되지 않는다.
> 그래서 JDK 17 경로를 **사용자 전역 Gradle 설정** `~/.gradle/gradle.properties`(=`%USERPROFILE%\.gradle\gradle.properties`) 에
> `org.gradle.java.home=C:/Users/TI2_User/.jdks/jbr-17.0.11` 로 지정해 둔다.
> (PC마다 경로가 다르고 민감하므로 리포의 `android/gradle.properties` 에는 넣지 않는다.)
> SDK 위치는 `android/local.properties` 의 `sdk.dir` 로 지정돼 있다(이 파일은 커밋 안 됨).
> 이 설정들 덕분에 환경변수 없이 `npm run build:apk` 만으로 빌드된다.
>
> **다른 PC에서 처음 빌드할 때**는 위 전역 `gradle.properties` 에 본인 JDK 17 경로를,
> `android/local.properties` 에 본인 SDK 경로(`sdk.dir`)를 적어주면 된다.

### Android Studio 없이 SDK만 설치한 방법 (참고/재현용)

```powershell
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
# 1) command line tools 다운로드 & 압축 해제 -> $sdk\cmdline-tools\latest
# 2) 라이선스 동의 (대화형 프롬프트가 막히면 licenses 해시 파일을 직접 작성)
# 3) 패키지 설치
$env:JAVA_HOME = "C:\Users\TI2_User\.jdks\jbr-17.0.11"
& "$sdk\cmdline-tools\latest\bin\sdkmanager.bat" --sdk_root="$sdk" `
    "platform-tools" "platforms;android-34" "build-tools;34.0.0"
```

## 2. 최초 1회 설정

프로젝트 루트(`sudoku-web/`)에서:

```powershell
# 1) 의존성 설치
npm install

# 2) 정적 웹 빌드 (app/ -> www/)
npm run build:www

# 3) Capacitor 초기화 (capacitor.config.json 이 이미 있으면 생략 가능)
npx cap init Sudoku com.tisquare.sudoku --web-dir=www

# 4) 안드로이드 플랫폼 추가 (android/ 폴더 생성)
npx cap add android
```

## 3. 빌드 & 실행

코드를 수정할 때마다:

```powershell
# 웹 빌드 + 네이티브로 복사
npm run sync
```

### 방법 A — Android Studio에서 빌드 (권장, 처음엔 이게 편함)

```powershell
npm run open:android
```

Android Studio가 열리면 상단 ▶(Run) 버튼으로 에뮬레이터/실기기에 바로 설치하거나,
`Build > Build Bundle(s) / APK(s) > Build APK(s)` 로 APK를 만듭니다.

### 방법 B — 명령줄에서 디버그 APK 빌드

```powershell
npm run build:apk
```

생성 위치:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

이 디버그 APK는 폰에 직접 설치해 테스트할 수 있습니다(설정에서 "출처를 알 수 없는 앱" 허용 필요).

## 4. 배포용(서명된) APK

플레이스토어 배포나 정식 배포는 **서명된 릴리스 빌드**가 필요합니다.

```powershell
# 키스토어 생성 (1회)
keytool -genkey -v -keystore sudoku-release.keystore -alias sudoku -keyalg RSA -keysize 2048 -validity 10000
```

이후 `android/app/build.gradle` 에 서명 설정을 추가하고
`gradlew.bat assembleRelease` 또는 Android Studio의
`Build > Generate Signed Bundle / APK` 를 사용하세요. (키스토어 파일과 비밀번호는 분실 주의)

## 5. 나중에 "서버+WebView"(B안)로 바꾸려면

현재는 오프라인(LOCAL) 모드입니다. 서버 방식으로 전환하는 두 가지 방법:

**(1) API만 원격 서버로** — `app/static/js/api.js` 상단 수정:
```js
const MODE = "SERVER";
const SERVER_BASE = "https://your-server.com"; // Flask 서버 주소
```
그 후 `npm run sync` 만 다시 하면 됩니다. (UI는 앱에 내장, 퍼즐 생성·검증만 서버 호출)

**(2) 앱 전체를 원격 페이지로** — `capacitor.config.json` 에 추가:
```json
{ "server": { "url": "https://your-server.com", "cleartext": false } }
```
WebView가 번들 파일 대신 원격 사이트를 그대로 띄웁니다.

> 파이썬 서버 코드(`app/`)는 그대로 남아 있으므로 B안에서 재활용됩니다.

## 참고: 파일 구조

```
app/static/js/sudoku-core.js  # 파이썬 로직의 JS 포팅 (오프라인 퍼즐 생성/검증)
app/static/js/api.js          # LOCAL/SERVER 전환 어댑터
app/static/js/sudoku.js       # UI (어댑터만 호출)
build-www.js                  # Flask 템플릿 -> 정적 www/ 변환
capacitor.config.json         # Capacitor 설정
package.json                  # 빌드 스크립트
www/                          # 빌드 산출물 (gitignore, 자동 생성)
android/                      # 네이티브 프로젝트 (cap add android 로 생성)
```
