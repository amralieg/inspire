import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import builder_sweep as b  # noqa: E402


def row(branch, live, dirty=0, unpushed=0):
    return {"path": "/" + branch, "branch": branch, "dirty": dirty, "unpushed": unpushed, "live": live}


def test_the_beat_counts_the_dead_builders_to_close_beside_the_refill():
    rows = [row("a", True), row("b", False), row("c", False), row("d", False, dirty=1)]
    assert b.beat(rows, 14) == "live 1/14, refill 13, close 2"
