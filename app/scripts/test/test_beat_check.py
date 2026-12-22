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
