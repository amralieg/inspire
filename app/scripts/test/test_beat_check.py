import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import beat_check as b


def line(**k):
    import json
    return json.dumps(k) + "\n"


def test_req0934_flags_report_beat_without_sha():
    bad = line(ts="2026-12-14T10:48:00Z", kind="report", text="run 5 due soon")
    ok = line(ts="2026-12-14T10:48:00Z", kind="report", text="ZEROUC 1a2b3c4d5e")
    assert b.beat_without_sha(bad) == ["2026-12-14T10:48:00Z"]
    assert b.beat_without_sha(ok) == []


def test_req0938_due_without_beat():
    bad = line(kind="due", id="X", ts="2026-12-14T11:15:00Z")
    ok = line(kind="due", id="X", ts="2026-12-14T11:15:00Z") + line(kind="report", **{"for": "X"}, ts="2026-12-14T11:02:00Z")
    assert b.due_without_beat(bad) == ["X"]
    assert b.due_without_beat(ok) == []


def test_req0939_sweep_without_action():
    bad = line(kind="sweep", ts="t", text="b1 DONE")
    ok = line(kind="sweep", ts="t", text="b1 DONE", acted=True)
    assert b.sweep_without_action(bad) == ["X"]
    assert b.sweep_without_action(ok) == []


def test_req0941_sweep_gap():
    bad = line(kind="sweep", ts="2026-12-14T11:08:00Z") + line(kind="sweep", ts="2026-12-14T11:28:00Z")
    ok = line(kind="sweep", ts="2026-12-14T11:08:00Z") + line(kind="sweep", ts="2026-12-14T11:18:00Z")
    assert b.sweep_gap(bad) == ["X"]
    assert b.sweep_gap(ok) == []


def test_req0942_sweep_number_skipped():
    bad = line(kind="sweep", n=5) + line(kind="sweep", n=7)
    ok = line(kind="sweep", n=5) + line(kind="sweep", n=6)
    assert b.sweep_number_skipped(bad) == ["X"]
    assert b.sweep_number_skipped(ok) == []


def test_req0945_sweep_without_time():
    bad = line(kind="sweep", n=7)
    ok = line(kind="sweep", n=7, ts="2026-12-14T11:38:00Z")
    assert b.sweep_without_time(bad) == ["X"]
    assert b.sweep_without_time(ok) == []
