import importlib.util
import pathlib
import subprocess

_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "governor_gate.py"
_s = importlib.util.spec_from_file_location("governor_gate", _p)
g = importlib.util.module_from_spec(_s)
_s.loader.exec_module(g)


def _git(cwd, *a):
    return subprocess.run(["git", *a], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


def test_req_1021_three_lookups_go_to_scout():
    assert g.route_lookups(["grep", "read", "ls"]) == "scout"
    assert g.route_lookups(["grep", "edit", "ls"]) == "inline"


def test_req_1034_1044_unmerged_commit_is_reported(tmp_path):
    _git(tmp_path, "init", "-q", "-b", "dev")
    _git(tmp_path, "config", "user.email", "a@b.c")
    _git(tmp_path, "config", "user.name", "t")
    _git(tmp_path, "commit", "-q", "--allow-empty", "-m", "a")
    merged = _git(tmp_path, "rev-parse", "HEAD")
    _git(tmp_path, "checkout", "-q", "-b", "side")
    _git(tmp_path, "commit", "-q", "--allow-empty", "-m", "b")
    side = _git(tmp_path, "rev-parse", "HEAD")
    _git(tmp_path, "checkout", "-q", "dev")
    assert g.not_merged([merged], "dev", str(tmp_path)) == []
    assert g.not_merged([merged, side], "dev", str(tmp_path)) == [side]
    assert g.not_on_remote([merged], str(tmp_path / "none"), "dev", str(tmp_path)) == [merged]


def test_req_1035_1045_counts_done_features_not_issues():
    rows = (
        "| REQ-1 | d | ask | DONE | Important | n | e | s | | feature | - |\n"
        "| REQ-2 | d | ask | DONE | Important | n | e | s | | issue | Medium |\n"
        "| REQ-3 | d | ask | OPEN | Important | n | e | s | | feature | - |\n"
    )
    assert g.done_features(rows) == 1
    assert g.done_features(rows.splitlines()[1]) == 0


def test_req_1043_compare_goes_to_scratch_profile_only():
    assert g.compare_target_ok("my-uae")
    assert not g.compare_target_ok("prod")
