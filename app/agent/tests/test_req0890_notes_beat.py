import datetime
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import notes_beat  # noqa: E402

T = datetime.datetime


def test_beat_appended_only_after_30_minutes(tmp_path):
    p = tmp_path / "n.md"
    assert notes_beat.append_beat(p, "x", T(2026, 12, 14, 0, 0), T(2026, 12, 14, 0, 30))
    assert not notes_beat.append_beat(p, "y", T(2026, 12, 14, 0, 30), T(2026, 12, 14, 0, 50))
    assert p.read_text() == "2026-12-14T00:30Z x\n"
