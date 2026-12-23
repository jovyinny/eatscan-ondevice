#!/usr/bin/env bash
# Fails if any 64-bit native library in the APKs is not aligned for 16 KB memory pages.
set -euo pipefail
status=0
for apk in "$@"; do
  dir=$(mktemp -d)
  unzip -qo "$apk" 'lib/arm64-v8a/*' 'lib/x86_64/*' -d "$dir" 2>/dev/null || true
  for so in "$dir"/lib/*/*.so; do
    [ -e "$so" ] || continue
    if objdump -p "$so" | awk '/LOAD/ {print $NF}' | grep -qv '2\*\*1[4-9]'; then
      echo "Not 16 KB aligned: ${so#"$dir"/} in $(basename "$apk")"
      status=1
    fi
  done
  rm -rf "$dir"
done
[ $status -eq 0 ] && echo "All 64-bit native libraries are 16 KB aligned"
exit $status
