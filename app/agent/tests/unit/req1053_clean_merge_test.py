import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def run(repo, *a):
    subprocess.run(["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@t", *a], check=True, capture_output=True)


def test_merge_counts_only_when_its_sha_is_on_the_remote(tmp_path):
    remote, work = tmp_path / "r.git", tmp_path / "w"
    subprocess.run(["git", "init", "-q", "--bare", str(remote)], check=True)
    subprocess.run(["git", "init", "-q", "-b", "main", str(work)], check=True)
    run(work, "remote", "add", "origin", str(remote))
    (work / "a").write_text("a\n")
    run(work, "add", "."), run(work, "commit", "-qm", "a")
    run(work, "checkout", "-qb", "side")
    (work / "b").write_text("b\n")
    run(work, "add", "."), run(work, "commit", "-qm", "b")
    run(work, "checkout", "-q", "main")
    (work / "c").write_text("c\n")
    run(work, "add", "."), run(work, "commit", "-qm", "c")
    run(work, "merge", "-q", "--no-ff", "-m", "m", "side")
    assert g.clean_merges(str(work), "1 hour ago") == []
    run(work, "push", "-q", "origin", "main")
    sha = subprocess.run(["git", "-C", str(work), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
    assert g.clean_merges(str(work), "1 hour ago") == [sha]
