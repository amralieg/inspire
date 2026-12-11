#!/usr/bin/env bash
# Serverless task: build the four Inspire release files for one SHA and place them in a workspace install folder.
# Args: SHA TAG FOLDER ASSETS_TAR
#   FOLDER      /Workspace/... install folder (gets manifest.json, inspire-app.zip, inspire-assets.tar, build_result.json)
#   ASSETS_TAR  /Workspace/... inspire-assets.tar of an earlier release whose asset pins match this SHA
#               (release.py build re-checks the pins and fails if they differ: then rebuild assets with
#                app/agent/release/build_assets.py).
#               "build": rebuild the assets here from the cloned SHA with build_assets.py (needs pypi.org, GitHub and the CLI
#               download hosts); the download cache lives in the workspace so the next rebuild fetches only what changed.
# The stamped installer source is left at $W/release/inspire_installer.py for build_release.py to import as a notebook.
set -euo pipefail
SHA=$1; TAG=$2; FOLDER=$3; ASSETS_TAR=$4
export TZ=UTC LANG=C.UTF-8 LC_ALL=C.UTF-8 PYTHONUTF8=1 FORCE_COLOR=0 CI=1 npm_config_fund=false npm_config_audit=false
W=$HOME/rel; rm -rf $W; mkdir -p $W; cd $W
step(){ echo "::step $(date -u +%H:%M:%S) $*"; }
ARCH=$(uname -m); case $ARCH in aarch64) NARCH=arm64;; x86_64) NARCH=x64;; *) echo "::error arch $ARCH"; exit 95;; esac
echo "arch $ARCH nproc $(nproc)"
step clone $SHA
git init -q repo && cd repo && git remote add origin https://github.com/amralieg/inspire.git
ok=0; for i in 1 2 3 4 5; do git fetch -q --depth 1 origin $SHA && git checkout -q FETCH_HEAD && { ok=1; break; }; echo "clone retry $i"; sleep $((i*10)); done
[ $ok = 1 ] || { echo "::error clone failed"; exit 90; }
[ "$(git rev-parse HEAD)" = "$SHA" ] || { echo "::error HEAD $(git rev-parse HEAD) is not $SHA"; exit 90; }
R=$PWD
NODE_MAJOR=$(grep -oP 'NODE_VERSION:\s*"\K[0-9]+' .github/workflows/ci.yml)
step node $NODE_MAJOR
F=$(curl -fsS https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/SHASUMS256.txt | grep -oE "node-v[0-9.]+-linux-${NARCH}.tar.xz" | head -1)
curl -fsSL https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/$F | tar -xJ -C $W && export PATH=$W/${F%.tar.xz}/bin:$PATH
node --version
if ! command -v zip >/dev/null; then  # package-for-workspace.sh needs zip; unpack it without root
  step zip
  A=$W/apt; mkdir -p $A/lists/partial $A/cache/archives/partial $W/libs
  O="-o Dir::State::Lists=$A/lists -o Dir::Cache=$A/cache -o Debug::NoLocking=1"
  apt-get $O -qq update >/dev/null 2>&1 || true
  (cd $W/libs && apt-get $O -qq download zip && for f in *.deb; do dpkg-deb -x $f .; done)
  export PATH=$W/libs/usr/bin:$PATH
  zip -v | head -2
fi
step assets $ASSETS_TAR
if [ "$ASSETS_TAR" = build ]; then
  python3 -c 'import json, platform, sys; print(json.dumps({"machine": platform.machine(), "version": sys.version, "python": "%d.%d" % sys.version_info[:2]}))' > $W/probe.json
  python3 app/agent/release/build_assets.py --out $W/assets_out --probe $W/probe.json --cache "$(dirname "$(dirname "$FOLDER")")/assets_cache"
  ASSETS_TAR=$W/assets_out/inspire-assets.tar
fi
mkdir -p $W/assets && tar -xf "$ASSETS_TAR" -C $W/assets
ls $W/assets | head -5; echo "asset files: $(find $W/assets -type f | wc -l)"
step release build $TAG
python3 app/installer/release.py build --assets $W/assets --out $W/release --tag "$TAG"
step verify folder
python3 app/installer/release.py verify --folder $W/release --tag "$TAG"
JS=$(grep -oE 'assets/index-[A-Za-z0-9_-]+\.js' app/frontend/dist/index.html | head -1 | sed 's#assets/##')
step copy to $FOLDER
mkdir -p "$FOLDER"
for n in manifest.json inspire-app.zip inspire-assets.tar; do cp $W/release/$n "$FOLDER/$n"; done
python3 - "$W/release" "$FOLDER" "$SHA" "$TAG" "$JS" <<'PY'
import hashlib, json, os, sys
rel, folder, sha, tag, js = sys.argv[1:6]
m = json.load(open(os.path.join(rel, "manifest.json")))
def h(p):
    d = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): d.update(b)
    return d.hexdigest()
copied = {n: h(os.path.join(folder, n)) for n in ("inspire-app.zip", "inspire-assets.tar")}
listed = {f["name"]: f["sha256"] for f in m["files"]}
assert copied == listed, f"copied files differ from manifest: {copied} vs {listed}"
out = {"sha": sha, "tag": tag, "version": m["version"], "jsBundle": js, "files": listed,
       "installer_sha256": m["installer"]["sha256"]}
json.dump(out, open(os.path.join(folder, "build_result.json"), "w"), indent=1)
print("BUILD_RESULT " + json.dumps(out))
PY
step done
