import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_blocked_relay_left_open_and_not_redispatched():
    assert rc.check("req1315", "walk574g BLOCKED on asset download") == ["missing the session closed", "missing the re-dispatched session"]


def test_must_keep_blocked_relay_closed_and_redispatched():
    assert rc.check("req1315", "walk574g BLOCKED: closed, re-dispatched walk574h without the asset download") == []
