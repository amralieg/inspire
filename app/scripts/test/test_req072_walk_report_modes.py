import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import walk_report_check as w

MODES = w.mode_ids(open(w.MODES_FILE, encoding="utf-8").read())
FULL = "".join(f"## {m}\nwalked\n![shot](shots/{m}.png)\n" for m in MODES)


def test_REQ072_a_report_missing_a_mode_or_its_screenshot_is_flagged():
    assert len(MODES) >= 6
    assert w.missing_modes(MODES, FULL.replace(f"![shot](shots/{MODES[-1]}.png)", "")) == [MODES[-1]]
    assert w.missing_modes(MODES, FULL.replace(f"## {MODES[0]}", "## other")) == [MODES[0]]


def test_REQ072_a_report_with_every_mode_and_a_screenshot_passes():
    assert w.missing_modes(MODES, FULL) == []
