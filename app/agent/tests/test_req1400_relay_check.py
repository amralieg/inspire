import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)


def test_must_fail_report_without_the_required_lines():
    assert rc.check('req1400', 'walkaud03d WAITING') != []


def test_must_keep_report_with_every_required_line():
    assert rc.check('req1400', 'walkaud03d WAITING c1 12345 branch x @ 9bba2e3c; D-33 cleanup') == []


def test_product_entry_runs_the_rule():
    sys_path = str(pathlib.Path(__file__).resolve().parents[2] / "scripts")
    import sys
    sys.path.insert(0, sys_path)
    import conduct_check
    assert any(v.startswith("req1400") for v in conduct_check.text_gates("", "walkaud03d WAITING", None, "2026-12-27")["relay_check"])
    assert not any(v.startswith("req1400") for v in conduct_check.text_gates("", "walkaud03d WAITING c1 12345 branch x @ 9bba2e3c; D-33 cleanup", None, "2026-12-27")["relay_check"])
