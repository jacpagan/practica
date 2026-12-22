#!/usr/bin/env bash
set -euo pipefail
TASK_ROOT=$(cd "$(dirname "$0")/.." && pwd)
TASK_PRIVATE="$TASK_ROOT/local-drumming"
umask 077
mkdir -p "$TASK_PRIVATE/bin" "$TASK_PRIVATE/module-cache"
TASK_BINARY="$TASK_PRIVATE/bin/clip-tracker"
TASK_CORE="$TASK_ROOT/apps/ios/Sources/DrummingCore/TemplateTracker.swift"
TASK_ENGINE="$TASK_ROOT/tools/clip-replay/main.swift"
if [ ! -x "$TASK_BINARY" ] || [ "$TASK_CORE" -nt "$TASK_BINARY" ] || [ "$TASK_ENGINE" -nt "$TASK_BINARY" ]; then
  echo 'Building the local video reader and shared tracker…'
  swiftc -O -module-cache-path "$TASK_PRIVATE/module-cache" \
    -sdk "$(xcrun --sdk macosx --show-sdk-path)" \
    "$TASK_CORE" "$TASK_ENGINE" -o "$TASK_BINARY"
fi
exec python3 "$TASK_ROOT/tools/clip-replay/server.py" "$@"
