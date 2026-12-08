#!/usr/bin/env bash
# One Inspire CI shard on Databricks serverless. Mirrors .github/workflows/ci.yml of the checked-out SHA.
# Args: SHA SUITE SHARD SHARDS   (SUITE: python|backend|frontend|funit|shell|installer|checks)
set -uo pipefail
SHA=$1; SUITE=$2; SHARD=${3:-1}; SHARDS=${4:-1}
export PSYCOPG_IMPL=python TZ=UTC LANG=C.UTF-8 LC_ALL=C.UTF-8 PYTHONUTF8=1 FORCE_COLOR=0 CI=1 npm_config_fund=false npm_config_audit=false
[ "$SUITE" = python ] && { unset FORCE_COLOR; export NO_COLOR=1; }  # Python 3.13 treats any non-empty FORCE_COLOR as force-colour (v295 ANSI traceback; WS-FIX 12-07)
W=$HOME/ci; mkdir -p $W; cd $W
ARCH=$(uname -m); case $ARCH in aarch64) NARCH=arm64;; x86_64) NARCH=x64;; *) echo "::error arch $ARCH"; exit 95;; esac
# serverless refuses TCP to 127.0.0.1/::1; the repo's test servers bind INSPIRE_TEST_HOST (sync Q-C22-5), so use this host's own IPv4
if [ "${IS_SERVERLESS:-}" = TRUE ]; then export INSPIRE_TEST_HOST=$(hostname -I | tr ' ' '\n' | grep -m1 -E '^[0-9]+\.'); fi
export NO_PROXY="${NO_PROXY:+$NO_PROXY,}${INSPIRE_TEST_HOST:-127.0.0.1},127.0.0.1,localhost"; export no_proxy="$NO_PROXY"
echo "test host ${INSPIRE_TEST_HOST:-127.0.0.1}"
echo "arch $ARCH nproc $(nproc) inotify_watches $(cat /proc/sys/fs/inotify/max_user_watches 2>/dev/null) inotify_instances $(cat /proc/sys/fs/inotify/max_user_instances 2>/dev/null) ulimit_n $(ulimit -n)"
env | grep -iE '^(https?_proxy|no_proxy|all_proxy)=' | sed -E 's#(://)[^@/]*@#\1***@#' 
step(){ echo "::step $(date -u +%H:%M:%S) $*"; }
step clone $SHA
git init -q repo && cd repo && git remote add origin https://github.com/amralieg/inspire.git
ok=0; for i in 1 2 3 4 5; do git fetch -q --depth 1 --filter=blob:none origin $SHA && git checkout -q FETCH_HEAD && { ok=1; break; }; echo "clone retry $i"; sleep $((i*10)); done
[ $ok = 1 ] || { echo "::error clone failed"; exit 90; }
R=$PWD
need_node(){ [[ $SUITE == python || $SUITE == installer ]] && return 1; return 0; }
[[ $SUITE == regen ]] && git fetch -q --filter=blob:none --depth 2 origin $SHA
need_py(){ [[ $SUITE == regen ]] && return 0; [[ $SUITE == shell || $SUITE == frontend || $SUITE == uifile ]] && return 1; return 0; }
need_pw(){ [[ $SUITE == backend || $SUITE == frontend || $SUITE == funit || $SUITE == shell || $SUITE == uifile ]]; }
NODE_MAJOR=$(grep -oP 'NODE_VERSION:\s*"\K[0-9]+' .github/workflows/ci.yml); PYV=$(grep -oP 'PYTHON_VERSION:\s*"\K[0-9.]+' .github/workflows/ci.yml)
if true; then  # every suite: python tests shell out to node, and the image node is the wrong arch on aarch64
  step node $NODE_MAJOR
  F=$(curl -fsS https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/SHASUMS256.txt | grep -oE "node-v[0-9.]+-linux-${NARCH}.tar.xz" | head -1)
  curl -fsSL https://nodejs.org/dist/latest-v${NODE_MAJOR}.x/$F | tar -xJ -C $W && export PATH=$W/${F%.tar.xz}/bin:$PATH
  node --version
fi
if need_py || [[ $SUITE == checks ]]; then
  step python $PYV
  PYDEPS=$(python3 - <<'PY'
import re
t=open('.github/workflows/ci.yml').read()
m=re.search(r'PY_DEPS: >-\n((?:\s{4}.*\n)+)',t); print(' '.join(m.group(1).split()))
PY
)
  uv python install -q $PYV 3.13 && uv venv -q -p $PYV $W/venv && . $W/venv/bin/activate && uv pip install -q $PYDEPS jsonschema || { echo "::error python deps"; exit 91; }
  export INSPIRE_PRE_314_PYTHON=$(uv python find 3.13)
  python --version
  userlibs_needed=1
fi
userlibs(){ # unpack missing shared libs and fonts without root
  step userlibs
  A=$W/apt; mkdir -p $A/lists/partial $A/cache/archives/partial $W/libs
  O="-o Dir::State::Lists=$A/lists -o Dir::Cache=$A/cache -o Debug::NoLocking=1"
  apt-get $O -qq update >/dev/null 2>&1
  (cd $W/libs && apt-get $O -qq download libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libxkbcommon0 libatspi2.0-0t64 libxcomposite1 libxdamage1 libxrandr2 libxfixes3 libgbm1 libpango-1.0-0 libcairo2 libasound2t64 libnss3 libnspr4 libdrm2 libxshmfence1 fonts-noto-core fonts-dejavu-core libharfbuzz-subset0 libpangoft2-1.0-0 libpq5 zip unzip 2>&1 | tail -3; for f in *.deb; do dpkg-deb -x $f .; done)
  export LD_LIBRARY_PATH=$W/libs/usr/lib/${ARCH}-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}
  export PATH=$PATH:$W/libs/usr/bin   # c49: zip/unzip for offlineInstall (serverless has none); appended so system tools win
  mkdir -p $HOME/.local/share/fonts && cp -r $W/libs/usr/share/fonts/* $HOME/.local/share/fonts/ 2>/dev/null; fc-cache -f >/dev/null 2>&1 || true
}
pw(){ step playwright $1; (cd $1 && npx playwright install chromium chromium-headless-shell 2>&1 | grep -vE '^\s+at ' | tail -6); }
npmci(){ step npm ci $1; (cd $1 && npm ci --no-audit --no-fund --loglevel=error) || { echo "::error npm ci $1"; exit 92; }; }
{ need_pw || [ "${userlibs_needed:-0}" = 1 ]; } && userlibs
rc=0
case $SUITE in
 python) cd app/agent
   mapfile -t files < <(SHARD=$((SHARD-1)) SHARDS=$SHARDS GITHUB_WORKSPACE=$R python - <<'PY'
import json, os, statistics, sys
seconds = json.load(open(os.path.join(os.environ["GITHUB_WORKSPACE"], ".github", "python-unit-seconds.json")))
# C49-CI-07: collect every agent test file, not only tests/unit/*_test.py (13 files never ran: tests/test_*.py, tests/unit/test_*.py)
names = sorted(["unit/" + n for n in os.listdir("tests/unit") if n.endswith("_test.py") or (n.startswith("test_") and n.endswith(".py"))]
               + [n for n in os.listdir("tests") if n.startswith("test_") and n.endswith(".py")])
default = statistics.median(seconds.values())
bins = [[0.0, i, []] for i in range(int(os.environ["SHARDS"]))]
for name in sorted(names, key=lambda n: (-seconds.get(n.split("/")[-1], default), n)):
    low = min(bins, key=lambda b: (b[0], b[1])); low[0] += seconds.get(name.split("/")[-1], default); low[2].append(name)
shard = bins[int(os.environ["SHARD"])]
print(f"shard {os.environ['SHARD']}: {len(shard[2])} of {len(names)} files, {shard[0]:.0f} s measured", file=sys.stderr)
print("\n".join(f"tests/{n}" for n in sorted(shard[2])))
PY
)
   step pytest ${#files[@]} files
   python -m pytest -q --color=no -rfE -p no:cacheprovider --timeout=600 --durations=20 -o faulthandler_timeout=25 "${files[@]}"; rc=$? ;;
 installer) step pytest installer; python -m pytest -q --color=no -rfE -p no:cacheprovider --timeout=900 app/installer/test; rc=$? ;;
 backend) npmci app/backend; npmci app/frontend; pw app/frontend; cd app
   step node test backend $SHARD/$SHARDS
   node --test --test-reporter=spec --test-reporter-destination=stdout --test-shard=$SHARD/$SHARDS backend/test/*.test.js; rc=$? ;;
 frontend) npmci app/backend; npmci app/frontend; pw app/frontend; cd app/frontend
   step node test ui $SHARD/$SHARDS
   node --test --test-reporter=spec --test-concurrency=${UI_CONCURRENCY:-2} --test-shard=$SHARD/$SHARDS --test-timeout=120000 --test-global-setup=test/ui/prebundle.mjs 'test/ui/*.test.mjs'; rc=$? ;;
 funit) npmci app/backend; npmci app/frontend; pw app/frontend; cd app/frontend   # c49 C49-CI-08: app/frontend/test/*.test.mjs (207 files) never ran in any CI
   step node test frontend-unit $SHARD/$SHARDS
   node --test --test-reporter=spec --test-concurrency=3 --test-shard=$SHARD/$SHARDS --test-timeout=120000 'test/*.test.mjs'; rc=$? ;;
 shell) cd app/agent/agent/app_shell/web; npmci .; pw .; step build; npm run -s build || exit 93
   step node test shell $SHARD/$SHARDS
   node --test --test-reporter=spec --test-concurrency=${UI_CONCURRENCY:-2} --test-shard=$SHARD/$SHARDS --test-timeout=120000 'test/*.test.mjs'; rc=$? ;;
 checks) fail=0
   step notebook identical+parses; (cd app/agent/tests && cmp ../agent/dbx_inspire_ai_agent.ipynb ../../dbx_inspire_ai_agent.ipynb && python - <<'PY'
import ast
from _nbload import AGENT_NB, code_cells
cells = code_cells(AGENT_NB)
for i, src in enumerate(cells): ast.parse(src, filename=f"{AGENT_NB} code cell {i}")
print(f"{AGENT_NB}: {len(cells)} code cells parse")
PY
) || { echo "::fail notebook"; fail=1; }
   step notebook size; for nb in app/agent/agent/dbx_inspire_ai_agent.ipynb app/dbx_inspire_ai_agent.ipynb; do s=$(stat -c %s $nb); echo "$nb $s"; [ $s -lt 6000000 ] || { echo "::fail size $nb"; fail=1; }; done
   step bundle current; (cd app && node scripts/bundle-agent-notebook.mjs && git diff --exit-code --stat -- dbx_inspire_ai_agent.ipynb) || { echo "::fail bundle"; fail=1; }
   npmci app/agent/agent/app_shell/web
   step embed check; (cd app/agent && python agent/app_shell/embed.py check --build) || { echo "::fail embed"; fail=1; }
   js=app/agent/agent/app_shell/web/dist/assets/app.js; s=$(stat -c %s $js); echo "$js $s"; [ $s -lt 1300000 ] || { echo "::fail app.js size"; fail=1; }
   if [ -f "${LEAK_SCAN:-}" ]; then step leak scan; git fetch -q --filter=blob:none origin main && python "$LEAK_SCAN" "$R" origin/main || { echo "::fail leak"; fail=1; }; else echo "::warn leak scan not configured"; fi
   rc=$fail ;;
 uifile) npmci app/backend; npmci app/frontend; pw app/frontend; cd app/frontend
   step loopdiag; python3 -c "
import http.server,threading,urllib.request
s=http.server.HTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler); threading.Thread(target=s.serve_forever,daemon=True).start()
try: print('[loopdiag] python loopback', urllib.request.urlopen(f'http://127.0.0.1:{s.server_port}/',timeout=5).status)
except Exception as e: print('[loopdiag] python loopback ERR', e)"
   cp "$(dirname "$0")/loopdiag.mjs" ./loopdiag.mjs 2>/dev/null && timeout 400 node loopdiag.mjs; cat /proc/net/if_inet6 2>/dev/null | head -3; ip addr 2>/dev/null | head -8
   step node test ui file $SHARD
   DEBUG=${UIDEBUG:-} timeout 2700 node --test --test-reporter=spec --test-timeout=120000 --test-global-setup=test/ui/prebundle.mjs $(IFS=,; for f in $SHARD; do printf 'test/ui/%s ' "$f"; done); rc=$?  # c49 (from CUJ-B): --uifile takes a comma-separated list of bare file names
   ss -ltnp 2>/dev/null | head; ;;
 regen) rc=0
   npmci app/frontend; step frontend build; (cd app/frontend && npm run -s build) || rc=1
   npmci app/agent/agent/app_shell/web
   step embed write; (cd app/agent && python agent/app_shell/embed.py write && python agent/app_shell/embed.py write --notebook agent/inspire_lib.py) || rc=1
   step gen_notebooks write; (cd app/agent/agent && python gen_notebooks.py write) || rc=1
   step bundle; (cd app && node scripts/bundle-agent-notebook.mjs) || rc=1
   cp app/agent/agent/dbx_inspire_ai_agent.ipynb app/dbx_inspire_ai_agent.ipynb.cmp 2>/dev/null; cmp app/agent/agent/dbx_inspire_ai_agent.ipynb app/dbx_inspire_ai_agent.ipynb || echo "::warn notebook copies differ after bundle"; rm -f app/dbx_inspire_ai_agent.ipynb.cmp
   git add -A && git -c user.name=regen -c user.email=regen@example.com diff --cached --binary --stat | tail -3
   git diff --cached --binary | gzip -9 > "$REGEN_OUT/regen.patch.gz"; ls -l "$REGEN_OUT/regen.patch.gz"; echo "::regen files $(git diff --cached --name-only | wc -l)" ;;
 *) echo "unknown suite $SUITE"; rc=94 ;;
esac
step done rc=$rc
exit $rc
