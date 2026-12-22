import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import builder_sweep as b  # noqa: E402


def test_the_refill_target_comes_from_the_environment_and_falls_back_to_fourteen():
    assert b.default_target({"INSPIRE_BUILDER_TARGET": "6"}) == 6
    assert b.default_target({}) == 14
    assert b.default_target({"INSPIRE_BUILDER_TARGET": "x"}) == 14
