#!/usr/bin/env bash
# 게임 파일을 통째로 넣은 APK를 만든다.
set -euo pipefail
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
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
