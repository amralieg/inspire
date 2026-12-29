import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import check_req1535_run as c  # noqa: E402

DEEP, TEXT = c.STEPS


def rows(deep_minutes, text_minutes, throttled=0):
    return [{"step": DEEP, "started_at": "2026-12-20 10:00:00", "ended_at": f"2026-12-20 10:{deep_minutes:02d}:00", "rate_limit_errors": 0},
            {"step": "FullText_1", "started_at": f"2026-12-20 10:{deep_minutes:02d}:00", "ended_at": f"2026-12-20 10:{deep_minutes + text_minutes:02d}:00", "rate_limit_errors": throttled}]


def test_half_the_wall_time_and_no_throttling_passes():
    assert c.evaluate(rows(33, 15), rows(12, 10)) == []


def test_less_than_half_faster_fails():
    assert any("50%" in f for f in c.evaluate(rows(33, 15), rows(30, 10)))


def test_any_throttled_call_fails():
    assert any("429" in f for f in c.evaluate(rows(33, 15), rows(10, 5, throttled=1)))


def test_missing_steps_fail_and_cli_exit_code(tmp_path):
    assert c.evaluate([], rows(1, 1))
    before, after = tmp_path / "b.json", tmp_path / "a.json"
    before.write_text(json.dumps(rows(33, 15)))
    after.write_text(json.dumps(rows(33, 15)))
    assert c.main(["--before", str(before), "--after", str(after)]) == 1
    after.write_text(json.dumps(rows(10, 10)))
    assert c.main(["--before", str(before), "--after", str(after)]) == 0
