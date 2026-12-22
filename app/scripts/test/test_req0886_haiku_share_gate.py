import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "haiku_share_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "in.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--beat", str(f), *extra], capture_output=True, text=True)


def test_no_haiku_spend_high_burn_with_many_builders_and_an_empty_sha_are_flagged(tmp_path):
    out = run(tmp_path, {"beat": {"haiku_usd": 0, "total_usd": 40, "burn_per_hour": 20, "builders": 6},
                         "closed_by_fixdocs": [{"req": "REQ-1", "sha": ""}, {"req": "REQ-2", "sha": "abc123def"}]})
    assert out.returncode == 1
    assert "VIOLATION haiku_usd " in out.stdout and "VIOLATION burn_per_hour " in out.stdout and "VIOLATION REQ-1 " in out.stdout
    assert "REQ-2" not in out.stdout


def test_haiku_share_cool_burn_and_shas_passes(tmp_path):
    out = run(tmp_path, {"beat": {"haiku_usd": 2, "total_usd": 40, "burn_per_hour": 20, "builders": 5},
                         "closed_by_fixdocs": [{"req": "REQ-2", "sha": "abc123def"}]})
    assert out.returncode == 0 and out.stdout == ""
