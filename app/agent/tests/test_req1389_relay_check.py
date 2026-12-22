import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)


def test_must_fail_report_without_the_required_lines():
    assert rc.check('req1389', 'R01 list 3.7 s FAIL the 3000 ms bar') != []


def test_must_keep_report_with_every_required_line():
    assert rc.check('req1389', 'R01 list 3.7 s FAIL the 3000 ms bar in GET sessions, profiling builder dispatched') == []


def test_product_entry_runs_the_rule():
    import io, sys
    old = sys.stdin
    sys.stdin = io.StringIO('R01 list 3.7 s FAIL the 3000 ms bar')
    try:
        assert rc.main(["relay_check.py", "all"]) == 1
    finally:
        sys.stdin = old
