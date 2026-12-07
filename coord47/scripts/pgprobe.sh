set -x
uname -m; env | grep -iE 'openssl|ld_library|ssl' ; W=$HOME/p; mkdir -p $W; cd $W
uv python install -q 3.14 && uv venv -q -p 3.14 v && . v/bin/activate && uv pip install -q 'psycopg[binary]==3.3.6'
python -c 'import psycopg; print("binary-ok", psycopg.pq.__impl__)'
ldconfig -p | grep libpq
A=$W/apt; mkdir -p $A/lists/partial $A/cache/archives/partial $W/libs; O="-o Dir::State::Lists=$A/lists -o Dir::Cache=$A/cache -o Debug::NoLocking=1"
apt-get $O -qq update >/dev/null 2>&1; (cd $W/libs && apt-get $O -qq download libpq5 && for f in *.deb; do dpkg-deb -x $f .; done)
export LD_LIBRARY_PATH=$W/libs/usr/lib/$(uname -m)-linux-gnu
PSYCOPG_IMPL=python python -c 'import psycopg; print("python-ok", psycopg.pq.__impl__, psycopg.pq.version())'
which ld gcc
