import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import builder_sweep  # noqa: E402

ROWS = [{"path": "/a", "branch": "x", "dirty": 0, "unpushed": 0, "live": True}, {"path": "/b", "branch": "y", "dirty": 2, "unpushed": 1, "live": False}]


def test_json_report_counts_live_and_idle_builders():
    out = json.loads(builder_sweep.report(ROWS, True))
    assert out["live"] == 1 and out["idle"] == 1 and len(out["worktrees"]) == 2


def test_text_report_keeps_one_line_per_worktree():
    assert len(builder_sweep.report(ROWS).splitlines()) == 2
