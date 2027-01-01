# 왁뿌볼 부수기

왁스 코팅을 깨는 촉감 장난감 "왁뿌볼"을 무기 12종으로 때려 부수는 도트 인크리멘탈 게임입니다.
설치나 빌드 없이 `index.html`을 브라우저로 열면 바로 됩니다.

**[안드로이드 앱 내려받기 (APK)](https://github.com/wnstjd6338-stack/wakppu-ball/raw/main/download/wakppu-ball.apk)** · 안드로이드 7.0 이상, 인터넷 없이 실행됩니다.

## 조작

| 동작 | 방법 |
| --- | --- |
| 때리기 | 공을 클릭하거나 탭, 꾹 누르면 연속 공격 |
| 급소 노리기 | 공 위에서 반짝이는 점 맞히기 |
| 무기 바꾸기 | 아래 무기 줄, 또는 키보드 `1`~`0`, `-`, `=` |
| 키보드로 때리기 | `Space` |
| 특성 찍기 | 나무의 열매를 누르고 한 번 더 누르거나 찍기 단추 (꾹 누르면 연속) |
| 나무 둘러보기 | 끌기, 두 손가락으로 확대·축소, 키보드 화살표와 `Enter` |

진행은 브라우저에 자동 저장됩니다. 다른 기기로 옮길 때는 설정의 세이브 코드를 쓰세요.

## 파일

| 파일 | 내용 |
| --- | --- |
| `art.js` | 도트 원본. 글자 하나가 픽셀 하나 |
| `sfx.js` | 타격음과 배경음 합성기 (녹음 파일 없음) |
| `ball.js` | 껍질 조각 나누기, 금, 눌림과 출렁임 |
| `data.js` | 무기, 재질, 말랑이, 특성나무 97칸과 밸런스 공식 |
| `tree.js` | 특성나무 화면 |
| `game.js` | 타격 처리, 연출, 특성 효과, 저장 |

메뉴 글꼴은 [갈무리](https://github.com/quiple/galmuri)(SIL OFL 1.1)이고, 라이선스는 `fonts/OFL.md`에 있습니다.

## 안드로이드 앱

`android/build.sh`를 돌리면 인터넷 없이 되는 APK가 `android/out/`에 생깁니다.
우분투에서 `apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-21-jdk`만 있으면 됩니다.
서명 키(`android/wakppu.keystore`)는 저장소에 올리지 않습니다. 같은 키로 서명해야 기존 앱 위에 덮어 설치할 수 있습니다.
