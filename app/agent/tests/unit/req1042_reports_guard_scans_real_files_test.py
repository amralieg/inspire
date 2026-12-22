"""REQ-1042: the reports guard reads the tracked report files that exist (app/walks holds them; the root reports folder is banned) and the publish gate runs it."""
import importlib.util
import pathlib
import subprocess

APP = pathlib.Path(__file__).resolve().parents[3]
REPO = APP.parent
_spec = importlib.util.spec_from_file_location("ledger_publish_reports_scan", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)

SCRATCH = "_".join(["adb", "fe", "uae", "123"])


def repo_with(tmp_path, files):
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    for name, text in files.items():
        target = tmp_path / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")
    subprocess.run(["git", "add", "-A"], cwd=tmp_path, check=True)
    return tmp_path


def test_the_real_tree_has_report_files_and_none_names_a_catalog():
    tracked = subprocess.run(["git", "ls-files", *lp.REPORT_ROOTS], cwd=REPO, capture_output=True, text=True, check=True).stdout.split()
    assert any(name.endswith(".md") for name in tracked)
    assert lp.report_leaks(REPO) == []


def test_planted_scratch_catalog_in_a_walk_report_is_caught(tmp_path):
    root = repo_with(tmp_path, {"app/walks/c0/walk.md": f"fixture {SCRATCH}.bronze.orders read\n", "reports/c0/r.md": "select * from zz_unlisted.bronze.orders\n"})
    assert lp.report_leaks(root) == ["app/walks/c0/walk.md:1 (three-part name)", "reports/c0/r.md:1 (three-part name)"]


def test_must_keep_neutral_and_dotted_names_in_a_walk_report_pass(tmp_path):
    root = repo_with(tmp_path, {"app/walks/c0/walk.md": "read main.bronze.orders; test_x.Walk.test_y passes; other/file.md\n", "outside/x.md": f"{SCRATCH}.a.b\n"})
    assert lp.report_leaks(root) == []


def test_the_publish_check_fails_on_a_planted_report(tmp_path, monkeypatch, capsys):
    root = repo_with(tmp_path, {"app/walks/c0/walk.md": f"fixture {SCRATCH}.bronze.orders\n", "CLAUDE.md": "rules\n"})
    ledger = tmp_path / "ledger.md"
    ledger.write_text("# Ledger\n", encoding="utf-8")
    monkeypatch.setattr(lp, "REPO", root)
    assert lp.main(["--check", "--out", str(ledger)]) == 1
    assert "app/walks/c0/walk.md:1" in capsys.readouterr().out
