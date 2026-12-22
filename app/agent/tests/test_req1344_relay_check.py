import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_done_relay_not_recorded_archived_refilled():
    assert rc.check("req1344", "walkaud03b DONE") == ["missing the relay recorded", "missing the session archived", "missing the slot refilled"]


def test_must_keep_done_relay_recorded_archived_refilled():
    assert rc.check("req1344", "walkaud03b DONE: recorded, archived, refilled") == []
