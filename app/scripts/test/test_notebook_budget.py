import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import notebook_budget as n


def test_dsize_flags_headroom_under_100kb_and_keeps_the_current_notebook():
    assert n.over_budget(7_950_000)
    assert n.over_budget(5_900_802) == []
