import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_waiting_relay_without_record_close_followup_cleanup():
    assert len(rc.check("req1320", "walk620f WAITING")) == 4


def test_must_keep_waiting_relay_fully_handled():
    assert rc.check("req1320", "walk620f WAITING: recorded, closed, follow-up R04/R05 walk queued, cleanup done") == []
