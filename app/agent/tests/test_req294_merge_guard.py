"""REQ-294: the merge guard fails a merge that silently drops a lane's notebook line and passes a clean merge."""
import importlib.util
import pathlib
import subprocess


SCRIPT = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "merge_notebook_guard.py"
NB = "app/agent/agent/dbx_inspire_ai_agent.ipynb"
spec = importlib.util.spec_from_file_location("merge_notebook_guard", SCRIPT)
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)


def _git(repo, *args):
    return subprocess.run(["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@example.com", *args],
                          check=True, capture_output=True, text=True).stdout


def _commit(repo, text, msg):
    (repo / NB).write_text(text)
    _git(repo, "add", "-A")
    _git(repo, "commit", "-qm", msg)


def _repo(tmp_path):
    repo = tmp_path / "r"
    (repo / NB).parent.mkdir(parents=True)
    _git(repo, "init", "-q", "-b", "main")
    _commit(repo, "a\nPIN\nz\n", "base")
    _git(repo, "checkout", "-qb", "lane1")
    _commit(repo, "a\nLANE1_FIX\nPIN\nz\n", "lane1")
    _git(repo, "checkout", "-q", "main")
    _git(repo, "checkout", "-qb", "lane2")
    _commit(repo, "a\nPIN\nLANE2_FIX\nz\n", "lane2")
    _git(repo, "checkout", "-q", "main")
    _git(repo, "merge", "-q", "--no-ff", "-m", "m1", "lane1")
    return repo


def test_clean_merge_passes(tmp_path):
    repo = _repo(tmp_path)
    _git(repo, "merge", "-q", "--no-ff", "-m", "m2", "lane2")
    assert guard.dropped(str(repo), "HEAD", [NB]) == []
    assert guard.main(["--repo", str(repo), NB]) == 0


def test_merge_that_drops_a_parent_line_fails(tmp_path, capsys):
    repo = _repo(tmp_path)
    _git(repo, "merge", "-q", "--no-commit", "--no-ff", "lane2")
    (repo / NB).write_text("a\nPIN\nz\n")  # resolver kept neither lane's lines
    _git(repo, "add", "-A")
    _git(repo, "commit", "-qm", "m2 bad")
    assert guard.main(["--repo", str(repo), NB]) == 1
    out = capsys.readouterr().out
    assert "LANE1_FIX" in out and "LANE2_FIX" in out


def test_allow_file_excuses_a_superseded_line(tmp_path):
    repo = _repo(tmp_path)
    _git(repo, "merge", "-q", "--no-commit", "--no-ff", "lane2")
    (repo / NB).write_text("a\nLANE1_FIX\nPIN\nz\n")
    _git(repo, "add", "-A")
    _git(repo, "commit", "-qm", "m2 supersedes lane2")
    allow = tmp_path / "allow.txt"
    allow.write_text("LANE2_FIX\n")
    assert guard.main(["--repo", str(repo), "--allow", str(allow), NB]) == 0
    assert guard.main(["--repo", str(repo), NB]) == 1


def test_non_merge_commit_passes(tmp_path):
    repo = _repo(tmp_path)
    _git(repo, "reset", "-q", "--hard", "lane2")
    assert guard.main(["--repo", str(repo), NB]) == 0


def test_default_paths_cover_the_shipped_library_a_merge_can_drop_lines_from():
    assert {"app/agent/agent/inspire_lib.py", "app/inspire_lib.py"} <= set(guard.DEFAULT_PATHS)


def test_a_merge_that_drops_a_library_line_fails_by_default(tmp_path, capsys):
    lib = "app/inspire_lib.py"
    repo = tmp_path / "r"
    (repo / lib).parent.mkdir(parents=True)
    _git(repo, "init", "-q", "-b", "main")
    (repo / lib).write_text("a\nPIN\nz\n")
    _git(repo, "add", "-A"); _git(repo, "commit", "-qm", "base")
    _git(repo, "checkout", "-qb", "lane1")
    (repo / lib).write_text("a\nLIB_FIX\nPIN\nz\n")
    _git(repo, "commit", "-qam", "lane1")
    _git(repo, "checkout", "-q", "main")
    (repo / lib).write_text("a\nPIN\nother\nz\n")
    _git(repo, "commit", "-qam", "main")
    _git(repo, "merge", "-q", "--no-commit", "--no-ff", "lane1")
    (repo / lib).write_text("a\nPIN\nother\nz\n")
    _git(repo, "commit", "-qam", "bad merge")
    assert guard.main(["--repo", str(repo)]) == 1
    assert "LIB_FIX" in capsys.readouterr().out
