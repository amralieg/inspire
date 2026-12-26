import json
import subprocess
import sys
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "spend_guard_check.py"
GUARD = {"projected_per_day": 2121, "cap_per_day": 2000, "start": "2026-12-15T00:53:00Z", "end": "2026-12-15T01:00:00Z"}


def run(tmp_path, guard, events):
    g, e = tmp_path / "g.json", tmp_path / "e.json"
    g.write_text(json.dumps(guard))
    e.write_text(json.dumps(events))
    return subprocess.run([sys.executable, str(SCRIPT), "--guard", str(g), "--events", str(e)], capture_output=True, text=True)


def test_builder_created_during_hold_is_flagged(tmp_path):
    r = run(tmp_path, GUARD, [{"id": "b1", "kind": "builder_create", "ts": "2026-12-15T00:55:00Z"}])
    assert r.returncode == 1 and "b1" in r.stdout


def test_creation_outside_hold_or_under_cap_passes(tmp_path):
    assert run(tmp_path, GUARD, [{"id": "b2", "kind": "builder_create", "ts": "2026-12-15T01:05:00Z"}]).returncode == 0
    assert run(tmp_path, {**GUARD, "projected_per_day": 1500}, [{"id": "b3", "kind": "builder_create", "ts": "2026-12-15T00:55:00Z"}]).returncode == 0
