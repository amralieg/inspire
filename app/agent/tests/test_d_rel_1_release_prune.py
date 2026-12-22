import json
import pathlib
import subprocess
import sys

SCRIPT = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "release_prune_check.py"


def run(tmp_path, releases):
    f = tmp_path / "releases.json"
    f.write_text(json.dumps(releases))
    out = subprocess.run([sys.executable, str(SCRIPT), str(f)], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def rel(i, latest=False):
    return {"tagName": f"v{i}", "publishedAt": f"2026-01-{i:02d}T00:00:00Z", "isLatest": latest}


def test_five_or_fewer_prunes_nothing(tmp_path):
    assert run(tmp_path, [rel(i) for i in range(1, 6)]) == []


def test_more_than_five_prunes_only_oldest_beyond_five(tmp_path):
    assert run(tmp_path, [rel(i, i == 8) for i in range(1, 9)]) == ["v3", "v2", "v1"]


def test_latest_is_never_pruned(tmp_path):
    assert run(tmp_path, [rel(i, i == 1) for i in range(1, 8)]) == ["v2"]
