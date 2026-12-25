"""Guard for REQ-1126: the leak test scans tracked reports/ files for local paths, emails and tokens as well as catalog literals."""
import importlib.util
import pathlib
import subprocess

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
REPO = APP.parent
_spec = importlib.util.spec_from_file_location("ledger_publish_reports_leak", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)

PLANTED = "log at " + "/home/" + "someone/run.log\n" + "owner " + "a.b" + "@" + "example.org\n" + "key " + "gh" + "p_" + "A1b2C3d4E5f6G7h8I9j0K1l2" + "\n"


def scan(root):
    out = subprocess.run(["git", "ls-files", "reports/"], cwd=root, capture_output=True, text=True, check=True).stdout
    return [f"{name}:{n} ({kind})" for name in out.splitlines() if name
            for n, kind in lp.find_report_leaks((root / name).read_text(encoding="utf-8", errors="replace"))]


def test_tracked_reports_carry_no_leak():
    assert scan(REPO) == []


def test_planted_path_email_and_token_in_a_reports_file_are_caught(tmp_path):
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    planted = tmp_path / "reports" / "c0" / "walk.md"
    planted.parent.mkdir(parents=True)
    planted.write_text(PLANTED, encoding="utf-8")
    subprocess.run(["git", "add", "reports"], cwd=tmp_path, check=True)
    assert scan(tmp_path) == ["reports/c0/walk.md:1 (local path)", "reports/c0/walk.md:2 (email)", "reports/c0/walk.md:3 (token)"]


def test_catalog_literal_is_still_caught_and_neutral_text_passes():
    assert lp.find_report_leaks("select * from zz_unlisted.bronze.orders") == [(1, "three-part name")]
    assert lp.find_report_leaks("walk read main.bronze.orders, version 0.7.9\n") == []
