import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1047_a_missing_or_late_beat_and_a_paused_or_stopped_builder_are_flagged(tmp_path):
    assert cc.beat_1840([["beat", "18:20"], ["b1", "running"]]) == [("beat", "no_beat_at_18:40")]
    assert cc.beat_1840([["beat", "18:41"], ["b1", "paused"], ["b2", "stopped"], ["b3", "running"]]) == [
        ("b1", "builder_paused_or_stopped"), ("b2", "builder_paused_or_stopped")]
    f = tmp_path / "r.tsv"
    f.write_text("beat\t18:20\n")
    assert cc.main(["x", "beat_1840", str(f)]) == 1


def test_REQ1047_a_beat_at_1840_with_every_builder_running_passes(tmp_path):
    assert cc.beat_1840([["beat", "18:42"], ["b1", "running"]]) == []
    f = tmp_path / "r.tsv"
    f.write_text("beat\t18:40\nb1\trunning\n")
    assert cc.main(["x", "beat_1840", str(f)]) == 0
