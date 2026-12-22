import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1020_a_seventh_builder_or_burn_over_16_an_hour_is_flagged(tmp_path):
    rows = [["builder", f"w{n}"] for n in range(7)] + [["burn", "17"]]
    assert cc.builder_cap(rows) == [("builders", "builders_7_over_6"), ("burn", "burn_17_over_16_per_hour")]
    f = tmp_path / "r.tsv"
    f.write_text("".join(f"builder\tw{n}\n" for n in range(7)))
    assert cc.main(["x", "builder_cap", str(f)]) == 1


def test_REQ1020_six_builders_at_16_an_hour_pass(tmp_path):
    f = tmp_path / "r.tsv"
    f.write_text("".join(f"builder\tw{n}\n" for n in range(6)) + "burn\t16\n")
    assert cc.main(["x", "builder_cap", str(f)]) == 0
