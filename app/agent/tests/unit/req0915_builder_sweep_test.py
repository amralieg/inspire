import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import builder_sweep  # noqa: E402


def git(repo, *a):
    subprocess.run(["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@t", *a], check=True, capture_output=True)


def test_sweep_lists_each_worktree_with_live_and_dirty_state_and_stops_nothing(tmp_path):
    r = tmp_path / "r"
    r.mkdir()
    git(r, "init", "-q")
    (r / "a").write_text("x")
    git(r, "add", ".")
    git(r, "commit", "-qm", "c")
    w = tmp_path / "w"
    git(r, "worktree", "add", "-q", str(w), "-b", "lane")
    (w / "a").write_text("y")
    rows = {x["branch"]: x for x in builder_sweep.sweep(str(r), cwds={str(w / "sub")})}
    assert rows["lane"]["live"] is True and rows["lane"]["dirty"] == 1
    assert [x for x in rows.values() if x["path"] == str(r)][0]["live"] is False
