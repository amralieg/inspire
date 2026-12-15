#!/usr/bin/env bash
# Serverless CI task: unpack the source parts, install node, npm ci, Playwright Chromium, run node --test on given files.
# Args: PARTS_DIR OUT TESTFILE... (paths relative to app/frontend)
set -uo pipefail
PARTS=$1; OUT=$2; shift 2
export TZ=UTC LANG=C.UTF-8 LC_ALL=C.UTF-8 FORCE_COLOR=0 CI=1 npm_config_fund=false npm_config_audit=false
W=$HOME/ci; rm -rf $W; mkdir -p $W; cd $W
step(){ echo "::step $(date -u +%H:%M:%S) $*"; }
ARCH=$(uname -m); case $ARCH in aarch64) NARCH=arm64;; x86_64) NARCH=x64;; *) echo "::error arch $ARCH"; exit 95;; esac
step src; cat "$PARTS"/src.tgz.part* | tar -xz -C $W || exit 90
NODE_MAJOR=${NODE_MAJOR:-24}
step node $NODE_MAJOR
F=$(curl -fsS https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/SHASUMS256.txt | grep -oE "node-v[0-9.]+-linux-${NARCH}.tar.xz" | head -1)
curl -fsSL https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/$F | tar -xJ -C $W && export PATH=$W/${F%.tar.xz}/bin:$PATH
node --version || exit 96
step userlibs
A=$W/apt; mkdir -p $A/lists/partial $A/cache/archives/partial $W/libs
O="-o Dir::State::Lists=$A/lists -o Dir::Cache=$A/cache -o Debug::NoLocking=1"
apt-get $O -qq update >/dev/null 2>&1
(cd $W/libs && apt-get $O -qq download libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libxkbcommon0 libatspi2.0-0t64 libxcomposite1 libxdamage1 libxrandr2 libxfixes3 libgbm1 libpango-1.0-0 libcairo2 >/dev/null 2>&1; for d in *.deb; do dpkg -x $d . ; done)
export LD_LIBRARY_PATH=$W/libs/usr/lib/${ARCH}-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}
mkdir -p $HOME/.local/share/fonts && cp -r $W/libs/usr/share/fonts/* $HOME/.local/share/fonts/ 2>/dev/null; fc-cache -f >/dev/null 2>&1 || true
step npm-ci
(cd $W/app/frontend && npm ci --no-audit --no-fund --loglevel=error) || { echo "::error npm ci"; exit 92; }
(cd $W/app/backend && npm ci --no-audit --no-fund --loglevel=error) || { echo "::error npm ci backend"; exit 93; }
step chromium
(cd $W/app/frontend && npx playwright install chromium-headless-shell 2>&1 | grep -vE '^\s+at |%' | tail -3)
mkdir -p "$OUT"; cd $W/app/frontend
env | grep -i proxy | sed -E "s/=.*/=<set>/"
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
H=$(cp $W/../ci_loopback.mjs . 2>/dev/null; cp "$PARTS/ci_loopback.mjs" . && node ci_loopback.mjs); rm -f ci_loopback.mjs; [ -n "$H" ] && export INSPIRE_TEST_HOST=$H; echo "test host ${H:-default}"
rc=0
for t in "$@"; do
  step test $t
  node --test --test-concurrency=1 --test-global-setup=test/ui/prebundle.mjs "$t" 2>&1 | tee "$OUT/$(basename $t).log"; r=${PIPESTATUS[0]}
  echo "::result $t rc=$r"; [ $r -ne 0 ] && rc=$r
done
step done rc=$rc
exit $rc
