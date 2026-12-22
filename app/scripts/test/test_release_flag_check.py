import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import release_flag_check as r


def test_req151_rc_marked_latest_or_final_is_flagged_and_prerelease_passes():
    bad = {"tagName": "v1.5.4-rc.1", "isPrerelease": False, "isLatest": True}
    assert r.release_flags(bad) == ["v1.5.4-rc.1 is not marked pre-release", "v1.5.4-rc.1 is marked latest"]
    good = {"tagName": "v1.5.4-rc.1", "isPrerelease": True, "isLatest": False}
    assert r.release_flags(good) == []
    assert r.release_flags({"tagName": "v1.5.3", "isPrerelease": False, "isLatest": True}) == []

