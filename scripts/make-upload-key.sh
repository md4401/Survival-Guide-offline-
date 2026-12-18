#!/usr/bin/env bash
# Creates the Google Play UPLOAD key and prints what to paste into GitHub (Settings > Secrets and variables > Actions).
# Run it on your own computer, keep the .jks file and the passwords in a safe place (password manager + backup): if you lose the upload key you must ask Google to reset it.
# Usage: bash scripts/make-upload-key.sh
set -euo pipefail
command -v keytool >/dev/null || { echo "keytool not found: install a JDK (Java 17 or newer) first."; exit 1; }
OUT="${1:-upload-keystore.jks}"; ALIAS="${2:-upload}"
[ -e "$OUT" ] && { echo "$OUT already exists. Move it away first."; exit 1; }
read -r -s -p "Choose a keystore password (at least 8 characters): " PASS; echo
keytool -genkeypair -v -keystore "$OUT" -alias "$ALIAS" -keyalg RSA -keysize 4096 -validity 10000 -storepass "$PASS" -keypass "$PASS"
echo; echo "Created $OUT. Add these four repository secrets on GitHub:"
echo "  ANDROID_KEYSTORE_B64      = (the base64 below)"
echo "  ANDROID_KEYSTORE_PASSWORD = the password you typed"
echo "  ANDROID_KEY_ALIAS         = $ALIAS"
echo "  ANDROID_KEY_PASSWORD      = the same password"
echo; echo "----- ANDROID_KEYSTORE_B64 -----"; base64 -w0 "$OUT" 2>/dev/null || base64 "$OUT" | tr -d '\n'; echo
echo "--------------------------------"; echo "Never commit $OUT or share it."
