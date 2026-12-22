import pathlib
import subprocess
import sys

SCRIPT = pathlib.Path(__file__).resolve().parents[3] / "scripts" / "reports_catalog_guard.py"


def _run(tmp_path, text):
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    f = tmp_path / "reports" / "walk.md"
    f.parent.mkdir()
    f.write_text(text, encoding="utf-8")
    subprocess.run(["git", "add", "reports"], cwd=tmp_path, check=True)
    return subprocess.run([sys.executable, str(SCRIPT), str(tmp_path)], capture_output=True, text=True)


def test_script_exits_1_naming_path_and_line_for_a_planted_catalog(tmp_path):
    p = _run(tmp_path, "walk read " + "_".join(["adb", "fe", "uae", "123"]) + ".bronze.orders\n")
    assert p.returncode == 1 and p.stdout.strip() == "reports/walk.md:1 (three-part name)"


def test_script_exits_0_for_neutral_names(tmp_path):
    assert _run(tmp_path, "walk read main.bronze.orders\n").returncode == 0
