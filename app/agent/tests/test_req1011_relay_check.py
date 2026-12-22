import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)


def test_must_fail_merge_on_judged_not_caused_without_run_and_line():
    assert "missing a dev CI run id" in rc.check("req1011", "merging: failure judged not caused by this change")


def test_must_fail_moving_the_3000ms_bar():
    assert "moves the 3000 ms bar" in rc.check("req1011", "merge ok, raised the bar to 4000 from 3000 ms, run 1234567 line 9")


def test_must_keep_merge_quoting_the_same_failure_on_dev():
    assert rc.check("req1011", "judged not caused: same test fails on dev run 12345678 at line 42") == []
    assert rc.check("req1011", "merge clean, all tests green") == []
