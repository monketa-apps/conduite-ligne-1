#!/bin/bash
# Construit l'application Android avec la version actuelle du jeu : bash android/construire.sh [fichier.apk]
# Outils, sous Ubuntu : sudo apt install aapt apksigner zipalign libandroid-23-java default-jdk-headless zip curl
# android/cle.jks signe l'application. À garder précieusement, jamais dans le dépôt : sans elle, les joueurs doivent désinstaller avant une mise à jour.
set -euo pipefail
ICI=$(cd "$(dirname "$0")" && pwd); APK=$(realpath "${1:-$ICI/conduite-ligne-1.apk}"); CLE=${CLE:-$ICI/cle.jks}; export MDP=${MDP:-conduite}
SDK=${SDK:-/usr/lib/android-sdk/platforms/android-23/android.jar}; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/assets/three" "$T/classes"
cp "$ICI/../index.html" "$ICI/../credits.html" "$T/assets/"; cp -r "$ICI/../js" "$T/assets/"
for u in $(grep -o 'https://cdnjs[^"]*\.min\.js' "$ICI/../index.html" | sort -u); do curl -fsS "$u" -o "$T/assets/three/${u##*/}"; done
curl -fsS https://storage.googleapis.com/r8-releases/raw/8.5.35/r8.jar -o "$T/r8.jar"
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath "$SDK" -d "$T/classes" "$ICI"/src/*.java
java -cp "$T/r8.jar" com.android.tools.r8.D8 --release --min-api 24 --lib "$SDK" --output "$T" "$T"/classes/fr/conduite/ligne1/*.class
aapt package -f -M "$ICI/AndroidManifest.xml" -S "$ICI/res" -A "$T/assets" -I "$SDK" -F "$T/a.apk"
(cd "$T" && zip -q a.apk classes.dex)
zipalign -f 4 "$T/a.apk" "$T/b.apk"
[ -f "$CLE" ] || keytool -genkeypair -keystore "$CLE" -storepass:env MDP -keypass:env MDP -alias jeu -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Conduite ligne 1"
apksigner sign --ks "$CLE" --ks-pass env:MDP --out "$APK" "$T/b.apk"
rm -f "$APK.idsig"; echo "Application prête : $APK"
