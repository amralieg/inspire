import re
from pathlib import Path

LIB = Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py"


def test_REQ_419_every_elite_metadata_evidence_failure_is_logged_below_error():
    source = LIB.read_text(encoding="utf-8")
    calls = re.findall(r"self\.logger\.(\w+)\(f\"\[ELITE\] metadata evidence[^\"]*unavailable", source)
    assert len(calls) >= 2
    assert set(calls) == {"warning"}, calls
