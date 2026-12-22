import importlib.util
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")


def _check():
    spec = importlib.util.spec_from_file_location("merge_evidence_check", os.path.join(SCRIPTS, "merge_evidence_check.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_a_merge_on_judged_not_caused_without_a_dev_run_is_flagged():
    assert _check().violations("chore: merge x (failure judged not caused by this change)")


def test_a_merge_that_quotes_the_dev_run_and_line_passes():
    assert not _check().violations("chore: merge x (same failure on dev CI run 8841 test_foo.py:42)")


def test_moving_the_3000_ms_bar_is_flagged():
    assert _check().violations("test: raised the 3000 ms bar to pass")
    assert not _check().violations("test: keep the 3000 ms bar")
