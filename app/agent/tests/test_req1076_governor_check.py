import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


BEATS = [{"at": "2026-12-14T20:35Z", "builders": ["b1", "b2"]}]


def test_a_fresh_beat_naming_builders_and_two_closed_features_pass():
    closes = [{"kind": "feature", "sha": "abc", "at": "2026-12-14T20:50Z"}, {"kind": "feature", "sha": "def", "at": "2026-12-14T20:55Z"}]
    assert g.beat_violations(BEATS, closes, "2026-12-14T21:00Z", beat_by="2026-12-14T20:40Z", close_by="2026-12-14T21:00Z") == []


def test_a_stale_beat_a_beat_without_builders_and_a_missing_close_are_each_flagged():
    beats = [{"at": "2026-12-14T19:00Z"}]
    out = g.beat_violations(beats, [{"kind": "feature", "sha": None, "at": "2026-12-14T20:00Z"}], "2026-12-14T21:00Z", beat_by="2026-12-14T20:40Z", close_by="2026-12-14T21:00Z")
    assert out == ["beat stale over 30 min", "no beat naming builders by 2026-12-14T20:40Z", "0 of 2 features closed with a SHA by 2026-12-14T21:00Z"]
