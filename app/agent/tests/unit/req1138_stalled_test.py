import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import builder_sweep as b  # noqa: E402

ROWS = [{"branch": "a", "live": True, "quiet_s": 900}, {"branch": "b", "live": True, "quiet_s": 60}, {"branch": "c", "live": False, "quiet_s": 5000}]


def test_a_live_builder_with_no_commit_past_the_limit_is_stalled():
    assert [r["branch"] for r in b.stalled(ROWS, 360)] == ["a"]


def test_sweep_rows_carry_the_seconds_since_the_last_commit(tmp_path):
    import subprocess
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True)
    subprocess.run(["git", "-C", str(tmp_path), "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "c"], check=True)
    assert 0 <= b.sweep(str(tmp_path), cwds=set())[0]["quiet_s"] < 120
