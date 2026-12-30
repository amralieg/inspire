import importlib.util
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]


def _load():
    spec = importlib.util.spec_from_file_location("check_repo_root", ROOT / "app/scripts/check_repo_root.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_reports_folder_at_root_is_caught():
    assert _load().stray_root_entries(["reports/a.md", "app/x.py", "README.md"]) == ["reports"]


def test_allowed_root_layout_passes():
    assert _load().stray_root_entries(["app/x.py", "LICENSE", ".github/a.yml", "inspire_installer.py"]) == []


def test_reports_folder_is_git_ignored():
    assert "/reports/" in (ROOT / ".gitignore").read_text().splitlines()


def test_current_tree_has_no_stray_root_entries():
    import subprocess
    files = subprocess.run(["git", "ls-files"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
    assert _load().stray_root_entries([f for f in files if f]) == []


def test_premerge_check_runs_the_root_guard():
    assert "check_repo_root.py" in (ROOT / "app/scripts/premerge-check.sh").read_text()


def test_root_guard_passes_when_run_from_app_dir():
    import subprocess, sys
    r = subprocess.run([sys.executable, "scripts/check_repo_root.py"], cwd=ROOT / "app", capture_output=True, text=True)
    assert r.returncode == 0, r.stdout
