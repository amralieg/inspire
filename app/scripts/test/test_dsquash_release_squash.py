import os
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import release_squash_check as r


def run(cwd, *args):
    return subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, check=True).stdout.strip()


def repo(tmp_path, messages):
    run(tmp_path, "init", "-q")
    run(tmp_path, "config", "user.email", "dev@example.com")
    run(tmp_path, "config", "user.name", "dev")
    (tmp_path / "f").write_text("0")
    run(tmp_path, "add", "f")
    run(tmp_path, "commit", "-qm", "base")
    base = run(tmp_path, "rev-parse", "HEAD")
    for i, m in enumerate(messages):
        (tmp_path / "f").write_text(str(i + 1))
        run(tmp_path, "commit", "-qam", m)
    return base, run(tmp_path, "rev-parse", "HEAD^{tree}")


def test_DSQUASH_several_commits_a_private_name_or_a_different_tree_are_flagged(tmp_path, monkeypatch):
    base, tree = repo(tmp_path, ["one", "two for Acme"])
    monkeypatch.chdir(tmp_path)
    assert r.squash_problems(base, "HEAD", tree, ["acme"]) == ["commits_on_base=2", "private_name_in_log"]
    assert "tree_differs_from_walked" in r.squash_problems(base, "HEAD", "0" * 40, [])


def test_DSQUASH_one_commit_of_the_walked_tree_with_a_clean_log_passes(tmp_path, monkeypatch):
    base, tree = repo(tmp_path, ["release 1.0.0"])
    monkeypatch.chdir(tmp_path)
    assert r.squash_problems(base, "HEAD", tree, ["acme"]) == []


def test_DSQUASH_premerge_check_runs_the_release_squash_check_and_a_bad_history_fails_it(tmp_path):
    script = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "premerge-check.sh")
    assert "release_squash_check.py" in open(script, encoding="utf-8").read()
    base, tree = repo(tmp_path, ["one", "two"])
    names = tmp_path / "names"
    names.write_text("acme\n")
    cli = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "release_squash_check.py")
    bad = subprocess.run([sys.executable, cli, base, "HEAD", tree, str(names)], cwd=tmp_path, capture_output=True, text=True)
    assert bad.returncode == 1 and "commits_on_base=2" in bad.stdout
