#!/usr/bin/env bash
# Serverless walk task: node + Playwright Chromium (aarch64 or x86_64, no root), then run one walk script.
# Args: SCRIPT_DIR SCRIPT OUT [script args...]   (WALK_TOKEN and WALK_APP come from the environment, never printed)
set -uo pipefail
HERE=$1; SCRIPT=$2; OUT=$3; shift 3
export TZ=UTC LANG=C.UTF-8 LC_ALL=C.UTF-8 FORCE_COLOR=0 CI=1 npm_config_fund=false npm_config_audit=false
W=$HOME/walk; mkdir -p $W; cd $W
step(){ echo "::step $(date -u +%H:%M:%S) $*"; }
ARCH=$(uname -m); case $ARCH in aarch64) NARCH=arm64;; x86_64) NARCH=x64;; *) echo "::error arch $ARCH"; exit 95;; esac
echo "arch $ARCH nproc $(nproc)"
NODE_MAJOR=${NODE_MAJOR:-24}
step node $NODE_MAJOR
F=$(curl -fsS https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/SHASUMS256.txt | grep -oE "node-v[0-9.]+-linux-${NARCH}.tar.xz" | head -1)
curl -fsSL https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/$F | tar -xJ -C $W && export PATH=$W/${F%.tar.xz}/bin:$PATH
node --version || exit 96
step userlibs
A=$W/apt; mkdir -p $A/lists/partial $A/cache/archives/partial $W/libs
O="-o Dir::State::Lists=$A/lists -o Dir::Cache=$A/cache -o Debug::NoLocking=1"
apt-get $O -qq update >/dev/null 2>&1
(cd $W/libs && apt-get $O -qq download libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libxkbcommon0 libatspi2.0-0t64 libxcomposite1 libxdamage1 libxrandr2 libxfixes3 libgbm1 libpango-1.0-0 libcairo2 libasound2t64 libnss3 libnspr4 libdrm2 libxshmfence1 fonts-noto-core fonts-dejavu-core fonts-noto-color-emoji libharfbuzz-subset0 libpangoft2-1.0-0 2>&1 | tail -3; for f in *.deb; do dpkg-deb -x $f .; done)
export LD_LIBRARY_PATH=$W/libs/usr/lib/${ARCH}-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}
mkdir -p $HOME/.local/share/fonts && cp -r $W/libs/usr/share/fonts/* $HOME/.local/share/fonts/ 2>/dev/null; fc-cache -f >/dev/null 2>&1 || true
step playwright
mkdir -p $W/pw && cd $W/pw
[ -f package.json ] || echo '{"name":"walk","private":true,"type":"module"}' > package.json
npm i --no-audit --no-fund --loglevel=error playwright@1.62.1 >/dev/null || { echo "::error npm playwright"; exit 92; }
npx playwright install chromium-headless-shell 2>&1 | grep -vE '^\s+at |%' | tail -3
cp "$HERE"/*.mjs "$HERE"/*.txt "$HERE"/*.js $W/pw/
[ -d "$HERE/_shared" ] && cp -r "$HERE/_shared/." "$W/../"  # files a walk imports from outside this folder (../../frontend/...), same layout as under app/
step walk $SCRIPT
mkdir -p "$OUT"
node --import "$W/pw/walkSql.mjs" "$W/pw/$SCRIPT" --out "$OUT" "$@"
rc=$?
step done rc=$rc
exit $rc
