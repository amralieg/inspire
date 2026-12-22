import subprocess
import sys
from pathlib import Path

GATE = Path(__file__).resolve().parents[3] / "scripts" / "history_name_gate.py"


def git(repo, *a):
    subprocess.run(["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@t", *a], check=True, capture_output=True)


def gate(repo, names, rng, tmp_path):
    f = tmp_path / "names.txt"
    f.write_text(names)
    import os
    p = subprocess.run([sys.executable, str(GATE), str(repo), rng], capture_output=True, text=True, env={**os.environ, "INSPIRE_LEDGER_PRIVATE_NAMES": str(f)})
    return p.returncode, p.stdout


def repo_with(tmp_path, leaked):
    r = tmp_path / "r"
    r.mkdir()
    git(r, "init", "-q")
    (r / "a.txt").write_text("base\n")
    git(r, "add", ".")
    git(r, "commit", "-qm", "base")
    git(r, "tag", "pushed")
    (r / "a.txt").write_text("walked for zorbco\n" if leaked else "walked\n")
    git(r, "commit", "-qam", "next")
    if leaked:
        (r / "a.txt").write_text("walked\n")
        git(r, "commit", "-qam", "scrub")
    return r


def test_a_name_removed_in_a_later_commit_still_fails_the_unsquashed_history(tmp_path):
    r = repo_with(tmp_path, True)
    code, out = gate(r, "zorbco\n", "pushed..HEAD", tmp_path)
    assert code == 1 and "private name" in out


def test_a_squash_of_the_final_tree_passes_and_a_clean_history_passes(tmp_path):
    r = repo_with(tmp_path, True)
    git(r, "reset", "-q", "--soft", "pushed")
    git(r, "commit", "-qm", "squash")
    assert gate(r, "zorbco\n", "pushed..HEAD", tmp_path)[0] == 0
    assert gate(repo_with(tmp_path / "x" if (tmp_path / "x").mkdir() is None else tmp_path, False), "zorbco\n", "pushed..HEAD", tmp_path)[0] == 0
