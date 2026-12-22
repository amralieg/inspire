"""IPG-049: an MVP whose rule finds nothing still publishes. The publish check (Shell.check) raises no chart problem when the rule has no
exception in its whole scope; a stub of the real check with rule_finds_nothing broken (always False) does raise one."""
from rc2_zero_chart_test import PLAIN_STAKE, TESTED, _page, _problems, _shape
import shell_core


def _chart_problems(tmp_path):
    page = _page([PLAIN_STAKE, TESTED])
    return [p for p in _problems(tmp_path, page, _shape(page, unfiltered_money=0.0)) if "chart" in p]


def test_no_match_rule_publishes(tmp_path):
    assert _chart_problems(tmp_path) == []


def test_planted_broken_rule_check_blocks_the_publish(tmp_path, monkeypatch):
    monkeypatch.setattr(shell_core.Shell, "rule_finds_nothing", lambda self, *a, **k: False)
    assert _chart_problems(tmp_path), "the stub must block the publish, proving the test sees the rule check"
