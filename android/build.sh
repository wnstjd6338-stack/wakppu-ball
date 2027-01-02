#!/usr/bin/env bash
# 게임 파일을 통째로 넣은 APK를 만든다.
set -euo pipefail
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
# 버전은 세 곳이 같아야 한다. 주소에 붙는 ?v= 덕분에 업데이트 직후에도 옛 파일이 섞이지 않는다
V=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
if [ "$(grep -oF "?v=$V\"" ../index.html | wc -l)" != 7 ] || ! grep -qF "data-v=\"$V\"" ../index.html || ! grep -qF "const VER = '$V';" ../game.js; then
  echo "버전이 서로 다릅니다. AndroidManifest.xml은 $V 인데 index.html의 data-v와 ?v=, game.js의 VER을 똑같이 맞춰 주세요." >&2; exit 1
fi
KEY=${KEYSTORE:-wakppu.keystore}; PASS=${KEYSTORE_PASS:-wakppuball}
rm -rf build; mkdir -p build/assets build/classes out
cp ../index.html ../style.css ../*.js build/assets/; cp -r ../fonts build/assets/
javac -nowarn --release 8 -Xlint:-options -encoding UTF-8 -cp "$JAR" -d build/classes $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/classes
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I "$JAR" -0 arsc -0 woff2 -F build/raw.apk
(cd build && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 build/raw.apk build/aligned.apk
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias wakppu -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=wakppu"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --ks-key-alias wakppu --out out/wakppu-ball.apk build/aligned.apk
rm -f out/*.idsig; ls -l out/wakppu-ball.apk
