import os
import subprocess
import sys
import types

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OWNED = os.path.join(ROOT, "scripts", "live_walk", "owned_cleanup.py")


@pytest.fixture
def rc(release_tool, tmp_path, monkeypatch):
    monkeypatch.setenv("INSPIRE_CLEANUP_LEDGER", str(tmp_path / "ledger.txt"))
    return release_tool.load("rc_install")


def test_the_install_helper_records_the_app_before_it_submits_the_job(rc, tmp_path, monkeypatch):
    seen = {}
    for name in ("SubmitTask", "NotebookTask", "JobEnvironment", "Source"):
        monkeypatch.setattr(rc.jobs, name, lambda *a, **k: None, raising=False)
    monkeypatch.setattr(rc.jobs, "Source", types.SimpleNamespace(WORKSPACE=1), raising=False)
    monkeypatch.setattr(rc.jobs, "compute", types.SimpleNamespace(Environment=lambda **k: None), raising=False)

    def fake_submit(fn, **kwargs):
        seen["ledger_at_submit"] = open(tmp_path / "ledger.txt").read().split()
        return types.SimpleNamespace(response=types.SimpleNamespace(run_id=7))

    monkeypatch.setattr(rc, "retried", fake_submit)
    assert rc.submit(types.SimpleNamespace(jobs=types.SimpleNamespace(submit=None)), "v1", "/f", "scratch-app") == 7
    assert seen["ledger_at_submit"] == ["scratch-app"]


def test_an_unrecorded_name_is_still_refused(tmp_path):
    ledger = tmp_path / "ledger.txt"
    subprocess.run([sys.executable, OWNED, "--ledger", str(ledger), "--record", "scratch-app"], check=True)
    out = subprocess.run([sys.executable, OWNED, "--ledger", str(ledger), "--kind", "app", "--profile", "p", "other-app"],
                         capture_output=True, text=True, check=True).stdout
    assert "REFUSED other-app" in out and "would delete" not in out
