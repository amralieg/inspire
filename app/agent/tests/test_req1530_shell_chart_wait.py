"""REQ-1530 (ALREADY-ON-DEV 634179aeb6): the two shell tests that failed dev CI wait for the lazily loaded chart before counting it."""
import os
import re

WEB = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "agent", "app_shell", "web", "test")


def _src(name):
    with open(os.path.join(WEB, name), encoding="utf-8") as f:
        return f.read()


def _wait_precedes_first_count(src, anchor, wait_pat):
    """Must-fail shape: a count of the chart element with no wait before it. Returns True when a wait precedes the anchor."""
    i = src.index(anchor)
    return re.search(wait_pat, src[:i]) is not None


def test_focus_journey_waits_for_the_gauge_chunk_before_the_g4_count():
    src = _src("focusJourney.test.mjs")
    assert 'data-viz="gauge"] svg\').first().waitFor' in src
    assert _wait_precedes_first_count(src, "'the other charts still draw'", r'data-viz="gauge"\] svg.{0,40}\.waitFor')


def test_page_failure_waits_for_the_loss_trend_canvas_before_asserting_the_card():
    src = _src("pageFailure.test.mjs")
    assert re.search(r'loss_trend"\] canvas\x27\)\.waitFor', src)


def test_the_wait_check_catches_a_count_with_no_wait():
    """must-fail case: planted source without the wait is rejected by the same predicate."""
    bad = "await page.locator('x').count();\nconst t = 'the other charts still draw';"
    assert not _wait_precedes_first_count(bad, "'the other charts still draw'", r'data-viz="gauge"\] svg.{0,40}\.waitFor')
