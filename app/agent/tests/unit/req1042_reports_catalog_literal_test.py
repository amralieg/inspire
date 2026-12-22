"""Guard for REQ-1042: no tracked file under reports/ may name a real catalog.

The repo is public. A walk result under reports/ once named a scratch catalog (C74-FIX616-CATALOG-LITERAL). The detector is
find_catalog_literals in app/scripts/ledger_publish.py, which sits beside the ledger sanitizer and reuses its scratch-catalog
pattern; the allow-list of neutral placeholders lives there too. Failures print path and line only, never the name.
"""
import importlib.util
import pathlib
import subprocess

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
REPO = APP.parent
# Loaded under its own name so the module cache the leak-gate test fills (with its planted private names) is left alone.
_spec = importlib.util.spec_from_file_location("ledger_publish_reports_guard", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)

# Built from parts so this file carries no real-looking catalog literal itself.
PLANTED = "walk read " + "_".join(["adb", "fe", "uae", "123"]) + ".bronze.orders" + "\n" + '{"catalog": "' + "_".join(["inspire", "kinds", "rc9"]) + '"}\n'
NEUTRAL_ONLY = "walk read main.bronze.orders and my_catalog.silver.items\n" + '{"catalog": "example_catalog"}\n' + "see foo.test.js and 0.7.9\n"


def tracked_report_files(root=REPO):
    out = subprocess.run(["git", "ls-files", "reports/"], cwd=root, capture_output=True, text=True, check=True).stdout
    return [root / name for name in out.splitlines() if name]


def scan(files, root=REPO):
    found = []
    for path in files:
        for number, kind in lp.find_catalog_literals(path.read_text(encoding="utf-8", errors="replace")):
            found.append(f"{path.relative_to(root)}:{number} ({kind})")
    return found


def test_tracked_reports_name_no_real_catalog():
    assert scan(tracked_report_files()) == []


def test_planted_scratch_catalog_in_a_reports_file_is_caught(tmp_path):
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    planted = tmp_path / "reports" / "c0" / "walk.md"
    planted.parent.mkdir(parents=True)
    planted.write_text(PLANTED, encoding="utf-8")
    subprocess.run(["git", "add", "reports"], cwd=tmp_path, check=True)
    found = scan(tracked_report_files(tmp_path), tmp_path)
    assert found == ["reports/c0/walk.md:1 (three-part name)", "reports/c0/walk.md:2 (catalog field)"]


def test_unknown_non_scratch_catalog_is_caught_too():
    assert lp.find_catalog_literals("select * from zz_unlisted.bronze.orders") == [(1, "three-part name")]


def test_placeholder_names_pass(tmp_path):
    (tmp_path / "ok.md").write_text(NEUTRAL_ONLY, encoding="utf-8")
    assert scan([tmp_path / "ok.md"], tmp_path) == []


def test_premerge_cli_flags_planted_reports_catalog_and_passes_clean_repo(tmp_path, capsys):
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    planted = tmp_path / "reports" / "c0" / "walk.md"
    planted.parent.mkdir(parents=True)
    planted.write_text(PLANTED, encoding="utf-8")
    subprocess.run(["git", "add", "reports"], cwd=tmp_path, check=True)
    assert lp.main(["--check-reports", str(tmp_path)]) == 1
    assert "reports/c0/walk.md:1 (three-part name)" in capsys.readouterr().out
    planted.write_text(NEUTRAL_ONLY, encoding="utf-8")
    assert lp.main(["--check-reports", str(tmp_path)]) == 0
    assert lp.main(["--check-reports", str(REPO)]) == 0


def test_premerge_check_runs_the_reports_guard():
    script = (APP / "scripts" / "premerge-check.sh").read_text(encoding="utf-8").splitlines()
    runs = [l for l in script if not l.startswith("#") and "ledger_publish.py --check-reports" in l]
    assert runs == ["python3 scripts/ledger_publish.py --check-reports .."]
