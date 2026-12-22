import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import release_latest_check as r


def rel(tag, when, latest=False, draft=False):
    return {"tagName": tag, "publishedAt": when, "isLatest": latest, "isDraft": draft}


def test_req428_exactly_one_latest_and_it_is_the_newest(tmp_path, capsys):
    good = [rel("v1.5.3", "2026-11-10T00:00:00Z"), rel("v1.5.4-rc.1", "2026-11-17T00:00:00Z", latest=True)]
    assert r.latest_flags(good) == []
    stale = [rel("v1.5.3", "2026-11-10T00:00:00Z", latest=True), rel("v1.5.4-rc.1", "2026-11-17T00:00:00Z")]
    assert r.latest_flags(stale) == ["v1.5.3 is marked latest but v1.5.4-rc.1 is the newest release"]
    assert len(r.latest_flags([rel("a", "2026-01-01"), rel("b", "2026-02-01")])) == 1
    two = [rel("a", "2026-01-01", latest=True), rel("b", "2026-02-01", latest=True)]
    assert "2 releases marked latest" in r.latest_flags(two)[0]
    f = tmp_path / "bad.json"
    f.write_text(json.dumps(stale))
    assert r.main(["x", str(f)]) == 1
    f.write_text(json.dumps(good))
    assert r.main(["x", str(f)]) == 0
