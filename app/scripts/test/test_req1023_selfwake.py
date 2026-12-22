import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1023_the_sweep_at_17_09_must_exist_and_act_on_every_finished_or_stalled_builder_and_pause_none(tmp_path):
    rows = [["sweep", "17:09"], ["w1", "DONE", "closed"], ["w2", "BLOCKED"], ["w3", "paused", "x"]]
    assert cc.selfwake_REQ1023(rows) == [("w2", "BLOCKED_without_action"), ("w3", "builder_paused_or_stopped")]
    assert cc.selfwake_REQ1023([["w1", "DONE", "closed"]]) == [("sweep", "no_sweep_at_17:09")]
    f = tmp_path / "r.tsv"
    f.write_text("sweep\t17:09\nw2\tstalled\n")
    assert cc.main(["x", "selfwake_REQ1023", str(f)]) == 1


def test_REQ1023_a_timely_sweep_that_acted_on_everyone_passes(tmp_path):
    f = tmp_path / "r.tsv"
    f.write_text("sweep\t17:09\nw1\tDONE\tclosed\nw2\tworking\n")
    assert cc.main(["x", "selfwake_REQ1023", str(f)]) == 0
