import os
import shutil
import stat
import subprocess
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[3] / "scripts" / "premerge-check.sh"


def run(tmp_path, check_body):
    tree = tmp_path / "app"
    (tree / "scripts").mkdir(parents=True)
    shutil.copy(SCRIPT, tree / "scripts" / "premerge-check.sh")
    (tree / "scripts" / "merge_notebook_guard.py").write_text("")
    (tree / "scripts" / "shell_import_check.py").write_text(check_body)
    bin_dir = tmp_path / "bin"
    bin_dir.mkdir()
    node = bin_dir / "node"
    node.write_text("#!/bin/sh\nexit 0\n")
    node.chmod(node.stat().st_mode | stat.S_IEXEC)
    env = dict(os.environ, PATH=f"{bin_dir}:{os.environ['PATH']}")
    return subprocess.run(["bash", str(tree / "scripts" / "premerge-check.sh")], env=env, capture_output=True).returncode


def test_premerge_fails_when_the_shell_import_check_fails(tmp_path):
    assert run(tmp_path, "import sys\nsys.exit(1)\n") != 0


def test_premerge_passes_when_the_shell_import_check_passes(tmp_path):
    assert run(tmp_path, "") == 0
