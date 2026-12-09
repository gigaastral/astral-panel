#!/usr/bin/env bash
# Compila l'app Android di Pinky Panel senza Gradle: bastano l'SDK Android e un JDK 17+.
# Firma con $KEYSTORE / $KEYSTORE_PASSWORD (alias "pinky"); se mancano, crea android/pinky.keystore.
# Uscita: android/PinkyPanel.apk
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-${LOCALAPPDATA:-}/Android/Sdk}}"
[ -d "$SDK" ] || { echo "SDK Android non trovato: imposta ANDROID_HOME" >&2; exit 1; }
BT="$SDK/build-tools/$(ls "$SDK/build-tools" | sort -V | tail -n1)"
JAR="$SDK/platforms/$(ls "$SDK/platforms" | sort -V | tail -n1)/android.jar"
X=""; B=""
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) X=".exe"; B=".bat"
  [ -n "${JAVA_HOME:-}" ] || export JAVA_HOME="C:/Program Files/Android/Android Studio/jbr";;
esac
JBIN="${JAVA_HOME:+$JAVA_HOME/bin/}"

rm -rf build && mkdir -p build/gen build/classes build/dex
"$BT/aapt2$X" compile --dir res -o build/res.zip
"$BT/aapt2$X" link -I "$JAR" --manifest AndroidManifest.xml --java build/gen -o build/base.apk build/res.zip
"${JBIN}javac$X" --release 11 -nowarn -classpath "$JAR" -d build/classes $(find src build/gen -name '*.java')
"$BT/d8$B" --release --min-api 29 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk
(cd build/dex && "${JBIN}jar$X" uf ../unsigned.apk classes.dex)
"$BT/zipalign$X" -p -f 4 build/unsigned.apk build/aligned.apk

KS="${KEYSTORE:-pinky.keystore}"
if [ -z "${KEYSTORE_PASSWORD:-}" ]; then
  if [ ! -f keystore-password.txt ]; then
    od -An -tx1 -N16 /dev/urandom | tr -d ' \n' > keystore-password.txt
  fi
  KEYSTORE_PASSWORD=$(cat keystore-password.txt)
fi
if [ ! -f "$KS" ]; then
  "${JBIN}keytool$X" -genkeypair -keystore "$KS" -alias pinky -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KEYSTORE_PASSWORD" -keypass "$KEYSTORE_PASSWORD" -dname "CN=Pinky Panel" >/dev/null 2>&1
  echo "Creata una nuova chiave di firma: $KS (conservala, serve per gli aggiornamenti)"
fi
"$BT/apksigner$B" sign --ks "$KS" --ks-key-alias pinky --ks-pass "pass:$KEYSTORE_PASSWORD" --out PinkyPanel.apk build/aligned.apk 2>/dev/null
"$BT/apksigner$B" verify PinkyPanel.apk 2>/dev/null && echo "Pronto: android/PinkyPanel.apk"
