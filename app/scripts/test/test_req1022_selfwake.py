import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1022_the_sweep_at_17_03_must_exist_and_act_on_every_finished_or_stalled_builder_and_pause_none(tmp_path):
    rows = [["sweep", "17:03"], ["w1", "DONE", "closed"], ["w2", "BLOCKED"], ["w3", "paused", "x"]]
    assert cc.selfwake_REQ1022(rows) == [("w2", "BLOCKED_without_action"), ("w3", "builder_paused_or_stopped")]
    assert cc.selfwake_REQ1022([["w1", "DONE", "closed"]]) == [("sweep", "no_sweep_at_17:03")]
    f = tmp_path / "r.tsv"
    f.write_text("sweep\t17:03\nw2\tstalled\n")
    assert cc.main(["x", "selfwake_REQ1022", str(f)]) == 1


def test_REQ1022_a_timely_sweep_that_acted_on_everyone_passes(tmp_path):
    f = tmp_path / "r.tsv"
    f.write_text("sweep\t17:03\nw1\tDONE\tclosed\nw2\tworking\n")
    assert cc.main(["x", "selfwake_REQ1022", str(f)]) == 0
