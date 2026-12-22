import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)


def test_must_fail_report_without_the_required_lines():
    assert rc.check('req1399', 'fix1234wiz4 WAITING') != []


def test_must_keep_report_with_every_required_line():
    assert rc.check('req1399', 'fix1234wiz4 WAITING 12345 branch x @ 8c26f948e; D-33 cleanup') == []


def test_product_entry_runs_the_rule():
    import io, sys
    old = sys.stdin
    sys.stdin = io.StringIO('fix1234wiz4 WAITING')
    try:
        assert rc.main(["relay_check.py", "all"]) == 1
    finally:
        sys.stdin = old
