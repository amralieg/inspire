import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import builder_sweep as b  # noqa: E402

ROWS = [{"live": True}] * 3 + [{"live": False}] * 2


def test_the_beat_reports_live_over_target_and_how_many_to_refill():
    assert b.beat(ROWS, 14) == "live 3/14, refill 11, close 0"


def test_the_refill_never_goes_negative_and_render_uses_the_target():
    assert b.render(ROWS, target=2) == "live 3/2, refill 0, close 0"
