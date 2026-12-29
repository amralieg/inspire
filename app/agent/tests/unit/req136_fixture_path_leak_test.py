import pathlib
import sys

APP = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(APP / "scripts"))
import leak_scan_ci  # noqa: E402


def _lp():
    import ledger_publish
    return ledger_publish


OPERATOR = "am" + "r" + "_" + "ali"


def test_req136_a_fixture_folder_path_holding_the_operator_name_is_a_leak():
    assert _lp().find_leaks(f"tests/fixtures/{OPERATOR}/cases/one.json"), "operator-named fixture folder must be caught"
    assert _lp().find_leaks(f"/Users/{OPERATOR}/work/fixtures/one.json")


def test_req136_a_neutral_fixture_path_is_not_a_leak():
    assert _lp().find_leaks("tests/fixtures/cases/one.json") == []


def test_req136_a_push_after_a_failed_scan_exits_non_zero(tmp_path, capsys):
    scanner = tmp_path / "scan.py"
    scanner.write_text(f"import sys\nprint('ws diff vs base (added lines): 1 hit(s)')\nprint('  tests/fixtures/{OPERATOR}/x.json')\nsys.exit(1)\n")
    assert leak_scan_ci.main(["leak_scan_ci.py", str(scanner), "ws", "origin/main"]) == 1
    capsys.readouterr()


def test_req136_a_crashed_scanner_also_exits_non_zero(tmp_path, capsys):
    scanner = tmp_path / "scan.py"
    scanner.write_text("import sys\nprint('boom')\nsys.exit(2)\n")
    assert leak_scan_ci.main(["leak_scan_ci.py", str(scanner), "ws", "origin/main"]) == 1
    capsys.readouterr()
