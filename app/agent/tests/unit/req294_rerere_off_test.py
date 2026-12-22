import subprocess
import sys
from pathlib import Path

GUARD = Path(__file__).resolve().parents[3] / "scripts" / "merge_notebook_guard.py"


def run(repo):
    return subprocess.run([sys.executable, str(GUARD), "--repo", str(repo)], capture_output=True, text=True)


def repo(tmp_path, rerere):
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True)
    subprocess.run(["git", "-C", str(tmp_path), "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "c"], check=True)
    if rerere:
        subprocess.run(["git", "-C", str(tmp_path), "config", "rerere.enabled", "true"], check=True)
    return tmp_path


def test_rerere_on_fails_the_guard_and_names_the_fix(tmp_path):
    p = run(repo(tmp_path, True))
    assert p.returncode == 1 and "RERERE ON" in p.stdout


def test_must_keep_rerere_off_passes_the_guard(tmp_path):
    assert run(repo(tmp_path, False)).returncode == 0
