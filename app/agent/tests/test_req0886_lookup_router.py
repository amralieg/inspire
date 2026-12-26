import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import lookup_router  # noqa: E402


def test_three_or_more_lookups_go_to_scout():
    assert lookup_router.route(3) == "scout-haiku"
    assert lookup_router.route(2) == "inline"


def test_haiku_share_has_denominator():
    assert lookup_router.haiku_share({"haiku": 1, "opus": 3}) == 0.25
    assert lookup_router.haiku_share({}) is None
