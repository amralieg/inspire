import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import builder_sweep as b  # noqa: E402


def row(branch, live, dirty=0, unpushed=0):
    return {"path": "/" + branch, "branch": branch, "dirty": dirty, "unpushed": unpushed, "live": live}


def test_only_idle_clean_pushed_builders_are_closeable():
    rows = [row("a", False), row("b", True), row("c", False, dirty=1), row("d", False, unpushed=2)]
    assert [r["branch"] for r in b.closeable(rows)] == ["a"]
