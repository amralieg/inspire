"""REQ-179: a conflict resolved by a whole-file stage checkout (git checkout --theirs/--ours) drops the other lane's notebook
behaviour; the merge guard must catch that real merge, and must keep passing a hand-merged resolution of the same conflict.

Runs the guard on real git merges. The must-fail case plants a guard whose line comparison is broken and shows the same test
body fails against it.
"""
import pytest

from test_req294_merge_guard import NB, _commit, _git, guard


def _conflicted(tmp_path):
    repo = tmp_path / "r"
    (repo / NB).parent.mkdir(parents=True)
    _git(repo, "init", "-q", "-b", "main")
    _commit(repo, "a\nPIN\nz\n", "base")
    _git(repo, "checkout", "-qb", "lane1")
    _commit(repo, "a\nLANE1_FIX\nz\n", "lane1")
    _git(repo, "checkout", "-q", "main")
    _git(repo, "checkout", "-qb", "lane2")
    _commit(repo, "a\nLANE2_FIX\nz\n", "lane2")
    _git(repo, "checkout", "-q", "lane1")
    merge = __import__("subprocess").run(["git", "-C", str(repo), "merge", "--no-commit", "--no-ff", "lane2"],
                                         capture_output=True, text=True)
    assert merge.returncode != 0 and "CONFLICT" in merge.stdout  # the same line changed on both sides
    return repo


def _whole_file_checkout_is_caught(g, tmp_path, capsys):
    repo = _conflicted(tmp_path)
    _git(repo, "checkout", "--theirs", "--", NB)  # the stage-3 whole-file checkout that lost lane1
    _git(repo, "add", "-A")
    _git(repo, "commit", "-qm", "resolve by whole-file checkout")
    assert g.main(["--repo", str(repo), NB]) == 1
    assert "LANE1_FIX" in capsys.readouterr().out


def test_whole_file_stage_checkout_is_caught(tmp_path, capsys):
    _whole_file_checkout_is_caught(guard, tmp_path, capsys)


def test_hand_merged_resolution_of_the_same_conflict_passes(tmp_path):
    repo = _conflicted(tmp_path)
    (repo / NB).write_text("a\nLANE1_FIX\nLANE2_FIX\nz\n")
    _git(repo, "add", "-A")
    _git(repo, "commit", "-qm", "resolve by hand")
    assert guard.main(["--repo", str(repo), NB]) == 0


def test_a_guard_that_ignores_parent_lines_fails_the_catch(tmp_path, capsys, monkeypatch):
    monkeypatch.setattr(guard, "added_lines", lambda *a, **k: [])
    with pytest.raises(AssertionError):
        _whole_file_checkout_is_caught(guard, tmp_path, capsys)
