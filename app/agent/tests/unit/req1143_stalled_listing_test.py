import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import builder_sweep as b  # noqa: E402

ROWS = [{"path": "/a", "branch": "a", "dirty": 0, "unpushed": 0, "live": True, "quiet_s": 900}, {"path": "/b", "branch": "b", "dirty": 0, "unpushed": 0, "live": True, "quiet_s": 30}]


def test_stalled_minutes_lists_only_the_builders_quiet_that_long():
    out = b.render(ROWS, stalled_min=10).splitlines()
    assert len(out) == 1 and "\ta\t" in out[0]


def test_without_the_flag_every_builder_is_listed():
    assert len(b.render(ROWS).splitlines()) == 2
