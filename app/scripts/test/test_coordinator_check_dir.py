import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))

import coordinator_check as cc

def test_dir_runs_every_check_that_has_a_records_file_and_flags_the_gaps(tmp_path):
    (tmp_path / "selfwake_REQ1008.tsv").write_text("w2\tBLOCKED\n")
    (tmp_path / "idle_slots_filled.tsv").write_text("slot\tw11\tREQ-1\nslot\tw11\tREQ-2\n")
    assert cc.main(["x", "dir", str(tmp_path)]) == 1


def test_dir_with_clean_records_passes(tmp_path):
    (tmp_path / "selfwake_REQ1008.tsv").write_text("sweep\t16:09\nw1\tDONE\tclosed\n")
    assert cc.main(["x", "dir", str(tmp_path)]) == 0

