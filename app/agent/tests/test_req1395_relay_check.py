import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)


def test_must_fail_report_without_the_required_lines():
    assert rc.check('req1395', 'walkstart8 R01 PASS, cleanup NOT done') != []


def test_must_keep_report_with_every_required_line():
    assert rc.check('req1395', 'walkstart8 R01 PASS @ 1f7996a75, D-33 cleanup done') == []


def test_product_entry_runs_the_rule():
    import io, sys
    old = sys.stdin
    sys.stdin = io.StringIO('walkstart8 R01 PASS, cleanup NOT done')
    try:
        assert rc.main(["relay_check.py", "all"]) == 1
    finally:
        sys.stdin = old


def test_cleanup_not_done_is_flagged():
    assert rc.check("req1395", "walkstart8 R01 PASS @ 1f7996a75, cleanup NOT done") != []
