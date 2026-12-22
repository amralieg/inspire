import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)


def test_must_fail_report_without_the_required_lines():
    assert rc.check('req1385', 'fixw05links4 DONE: wizard W03-W09 PASS at 1440x900') != []


def test_must_keep_report_with_every_required_line():
    assert rc.check('req1385', 'fixw05links4 DONE: wizard W03-W09 PASS at 1440x900 and 1280x800, cleanup done') == []


def test_product_entry_runs_the_rule():
    import io, sys
    old = sys.stdin
    sys.stdin = io.StringIO('fixw05links4 DONE: wizard W03-W09 PASS at 1440x900')
    try:
        assert rc.main(["relay_check.py", "all"]) == 1
    finally:
        sys.stdin = old
