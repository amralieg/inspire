#!/usr/bin/env bash
# Build frontend (optional) and create InspireAI-workspace.zip for `npm run deploy` / deploy:inspire.
set -euo pipefail

CALLER_DIR="$(pwd)"
APP_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_ROOT"

OUT="${ARTIFACT_ZIP:-$APP_ROOT/dist/InspireAI-workspace.zip}"
case "$OUT" in
  /*) ;;
  *) OUT="$CALLER_DIR/$OUT" ;;
esac
mkdir -p "$(dirname "$OUT")"
OUT="$(cd "$(dirname "$OUT")" && pwd)/$(basename "$OUT")"

SKIP_BUILD="${SKIP_BUILD:-0}"
if [[ "$SKIP_BUILD" != "1" ]]; then
  echo "==> Installing frontend and backend build dependencies on this machine"
  npm_ci() {
    if [[ -f "$1/node_modules/.package-lock.json" && "$1/node_modules/.package-lock.json" -nt "$1/package-lock.json" ]]; then
      echo "    $1: node_modules already match package-lock.json, no npm registry needed"
    else
      (cd "$1" && npm ci "${@:2}" --no-audit --no-fund)
    fi
  }
  npm_ci frontend
  npm_ci backend --ignore-scripts
  echo "==> Building frontend (set SKIP_BUILD=1 to skip)"
  (cd frontend && npm run build)
else
  node "$APP_ROOT/scripts/dist-stamp.mjs"
fi

echo "==> Copying the agent notebook into the App"
node "$APP_ROOT/scripts/bundle-agent-notebook.mjs"

echo "==> Bundling the backend into backend/build/server.js"
node "$APP_ROOT/scripts/bundle-backend.mjs"

STAGE="$(mktemp -d "${TMPDIR:-/tmp}/inspire_app_stage.XXXXXX")"
trap 'rm -rf "$STAGE"' EXIT
app_files() {
  node -p "require('$APP_ROOT/backend/lib/appPaths.js').$1.join('\n')"
}
stage() {
  if [[ -z "$1" ]]; then
    return 0
  fi
  mkdir -p "$STAGE/$(dirname "$1")"
  cp -R "$APP_ROOT/$1" "$STAGE/$1"
}
APP_FILES="$(app_files APP_FILES)"
APP_FILES_WHEN_PRESENT="$(app_files APP_FILES_WHEN_PRESENT)"
while IFS= read -r item; do
  stage "$item"
done < <(printf '%s\n' "$APP_FILES")
while IFS= read -r item; do
  if [[ -n "$item" && -e "$APP_ROOT/$item" ]]; then
    stage "$item"
  fi
done < <(printf '%s\n' "$APP_FILES_WHEN_PRESENT")
if [[ -d installer ]]; then
  while IFS= read -r file; do
    mkdir -p "$STAGE/$(dirname "$file")"
    cp "$APP_ROOT/$file" "$STAGE/$file"
  done < <(find installer -type f ! -path '*/test/*' ! -path '*/__pycache__/*' ! -name '.DS_Store')
fi
find "$STAGE" -name '.DS_Store' -delete

rm -f "$OUT"
echo "==> Zipping to $OUT"
if command -v zip >/dev/null 2>&1; then
  (cd "$STAGE" && zip -r -X -q "$OUT" .)
else
  python3 - "$STAGE" "$OUT" <<'PY'
import os, sys, zipfile
root, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for d, dirs, files in os.walk(root):
        dirs.sort()
        for f in sorted(files):
            full = os.path.join(d, f)
            z.write(full, os.path.relpath(full, root))
PY
fi

echo "==> Checking the zip installs and runs with no internet and fits the 10MB workspace import limit"
if ! node "$APP_ROOT/scripts/offline-gate.js" "$OUT"; then
  rm -f "$OUT"
  echo "==> Removed $OUT because it failed the check above"
  exit 1
fi
echo "==> Done: $OUT ($(wc -c < "$OUT" | tr -d ' ') bytes)"
