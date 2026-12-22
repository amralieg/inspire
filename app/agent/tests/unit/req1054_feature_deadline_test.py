import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402
from req1045_done_since_test import commit  # noqa: E402
import subprocess  # noqa: E402


def test_deadline_fails_with_no_feature_done_and_passes_with_one(tmp_path):
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True)
    commit(tmp_path, "| REQ-1 | a | OPEN | feature |\n")
    commit(tmp_path, "| REQ-2 | b | DONE | issue |\n")
    r = g.feature_deadline(str(tmp_path), "1 hour ago")
    assert not r["met"] and r["missing"] == 1
    commit(tmp_path, "| REQ-1 | a | DONE | feature |\n| REQ-2 | b | DONE | issue |\n")
    r = g.feature_deadline(str(tmp_path), "1 hour ago")
    assert r["met"] and r["done"] == ["REQ-1"]
