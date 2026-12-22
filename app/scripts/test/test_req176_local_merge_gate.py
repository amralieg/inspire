import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "local_merge_gate.py")


def run(tmp_path, text):
    f = tmp_path / "commands.txt"
    f.write_text(text)
    return subprocess.run([sys.executable, SCRIPT, "--commands", str(f)], capture_output=True, text=True)


def test_a_push_or_remote_merge_under_a_local_merge_approval_is_flagged(tmp_path):
    out = run(tmp_path, "git merge lane/a\ngit -C wt push origin dev\ngh pr merge 12 --squash\ngit log -1\n")
    assert out.returncode == 1
    assert "VIOLATION 2 " in out.stdout and "VIOLATION 3 " in out.stdout
    assert "VIOLATION 1 " not in out.stdout and "VIOLATION 4 " not in out.stdout


def test_local_merges_pass(tmp_path):
    out = run(tmp_path, "git merge lane/a\ngit merge --no-ff lane/b\ngit status\n")
    assert out.returncode == 0 and out.stdout == ""
