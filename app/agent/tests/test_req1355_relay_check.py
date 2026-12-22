import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_idle_sessions_left_alone_without_eta():
    assert rc.check("req1355", "walkstart6 and walkexport404c are idle") == ["missing the session adopted or closed", "missing the dev merge ETA"]


def test_must_keep_idle_sessions_closed_with_eta():
    assert rc.check("req1355", "walkstart6 idle: closed; ETA 00:45Z for the dev merge") == []
