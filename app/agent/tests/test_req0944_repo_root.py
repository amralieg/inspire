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
