import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import secret_scan


def git(cwd, *args):
    subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True)


@pytest.fixture
def repo(tmp_path):
    git(tmp_path, "init", "-q")
    git(tmp_path, "config", "user.email", "t@example.com")
    git(tmp_path, "config", "user.name", "t")
    (tmp_path / "a.txt").write_text("clean\n")
    git(tmp_path, "add", "a.txt")
    git(tmp_path, "commit", "-q", "-m", "base")
    return tmp_path


def test_a_fixture_path_holding_an_operator_home_directory_is_flagged_in_the_pushed_diff(repo):
    (repo / "fixture.txt").write_text("path = '/home/jane.doe/work/fixtures/x'\n")
    git(repo, "add", "fixture.txt")
    git(repo, "commit", "-q", "-m", "add")
    hits = secret_scan.diff_hits("HEAD~1", cwd=repo)
    assert hits == [("fixture.txt", 1, "local-path")]


def test_placeholder_paths_and_unchanged_lines_pass(repo):
    (repo / "fixture.txt").write_text("a = '/home/user/x'\nb = '/Users/<name>/x'\nc = '/home/runner/work'\n")
    git(repo, "add", "fixture.txt")
    git(repo, "commit", "-q", "-m", "add")
    assert secret_scan.diff_hits("HEAD~1", cwd=repo) == []
    assert secret_scan.diff_hits("HEAD", cwd=repo) == []


def test_the_diff_gate_exits_one_on_a_hit(repo, monkeypatch, capsys):
    (repo / "f.txt").write_text("/Users/jane.doe/x\n")
    git(repo, "add", "f.txt")
    git(repo, "commit", "-q", "-m", "add")
    monkeypatch.chdir(repo)
    assert secret_scan.main(["--diff", "HEAD~1"]) == 1
    assert "f.txt:1: local-path" in capsys.readouterr().out
