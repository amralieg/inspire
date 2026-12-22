import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_no_creation_and_a_beat_with_freeze_and_family_rate_pass():
    beats = [{"at": "2026-12-13T04:30Z", "freeze": True, "family_rate": {"sonnet": 3.1}}]
    assert g.freeze_violations("2026-12-13T04:25Z", None, [{"id": "old", "at": "2026-12-13T04:00Z"}], beats) == []
    assert g.freeze_violations("2026-12-13T04:25Z", "2026-12-13T05:00Z", [{"id": "new", "at": "2026-12-13T05:10Z"}], []) == []


def test_a_builder_created_in_the_freeze_and_a_beat_without_freeze_or_rate_are_flagged():
    out = g.freeze_violations("2026-12-13T04:25Z", None, [{"id": "lane9", "at": "2026-12-13T04:40Z"}], [{"at": "2026-12-13T04:45Z", "freeze": True}])
    assert out == ["lane9: created 2026-12-13T04:40Z during the budget freeze", "beat 2026-12-13T04:45Z: freeze or family $/h missing"]
