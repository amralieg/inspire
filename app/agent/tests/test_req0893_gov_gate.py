import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_stamp_is_utc_and_drift_flags_ahead():
    now = G.datetime.datetime(2026, 12, 14, 0, 29, tzinfo=G.datetime.timezone.utc)
    assert G.utc_stamp(now) == "2026-12-14T00:29Z"
    assert G.drift_minutes("2026-12-14T00:45Z", now) == 16.0
    assert G.drift_minutes("2026-12-14T00:29Z", now) == 0.0
