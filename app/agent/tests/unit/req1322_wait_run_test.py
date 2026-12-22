import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_installer_wait_relay_needs_run_id_branch_and_sha():
    ok = g.waiting_on_run("walk574h WAITING on installer run 390580; branch scratch/c86 3a37e9546")
    assert ok == {"run": "390580", "branch": "scratch/c86", "sha": "3a37e9546", "complete": True}
    assert g.waiting_on_run("walk574h WAITING on installer run")["complete"] is False
