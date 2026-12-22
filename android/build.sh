#!/bin/sh
# Builds the debug APK in Docker; output lands in app/build/outputs/apk/debug.
set -e
cd "$(dirname "$0")"
docker build --platform linux/amd64 -t eatscan-android .
docker run --rm --platform linux/amd64 -v "$PWD":/src -v eatscan-gradle:/root/.gradle eatscan-android ./gradlew --no-daemon "${@:-assembleDebug}"
