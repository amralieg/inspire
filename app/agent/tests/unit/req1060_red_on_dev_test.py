import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_merge_only_when_every_red_also_shows_on_dev_else_quote_the_new_one():
    assert g.red_decision(["frontend_37"], ["frontend_37", "x"]) == {"action": "merge", "quote": []}
    assert g.red_decision(["frontend_37", "y"], ["frontend_37"]) == {"action": "quote", "quote": ["y"]}
