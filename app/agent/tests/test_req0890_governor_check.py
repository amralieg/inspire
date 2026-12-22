import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_beats_every_thirty_minutes_up_to_now_pass():
    assert g.beat_gap_violations(["2026-12-14T00:00Z", "2026-12-14T00:30Z"], "2026-12-14T01:00Z") == []


def test_a_long_silence_between_beats_and_since_the_last_beat_is_flagged_with_its_length():
    out = g.beat_gap_violations(["2026-12-13T15:12Z"], "2026-12-14T00:00Z")
    assert out == ["no beat for 528 min after 2026-12-13T15:12Z"]
    assert g.beat_gap_violations([], "2026-12-14T00:00Z") == []
