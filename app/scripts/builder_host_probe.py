import json
import os
import pathlib
import shlex
import subprocess
import sys

CONDUCT = pathlib.Path(__file__).resolve().parent / "conduct_check.py"
PROBE = "ssh -o BatchMode=yes -o ConnectTimeout=5 {host} true"


def host_up(host, cmd=None):
    try:
        return subprocess.run(shlex.split((cmd or os.environ.get("BUILDER_PROBE_CMD") or PROBE).format(host=shlex.quote(host))), capture_output=True, timeout=30).returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def probe(folder, cmd=None):
    path = pathlib.Path(folder) / "state.json"
    state = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    out = []
    for b in state.get("builders", []):
        if b.get("host") and b.get("id") and str(b.get("state") or "").upper() not in ("DONE", "BLOCKED", "WAITING"):
            up = host_up(b["host"], cmd)
            subprocess.run([sys.executable, str(CONDUCT), "builder", str(folder), f"id={b['id']}", f"host_up={str(up).lower()}"], check=True)
            out.append((b["id"], up))
    return out


if __name__ == "__main__":
    for i, up in probe(sys.argv[1]):
        print(f"{i} host_up={str(up).lower()}")
