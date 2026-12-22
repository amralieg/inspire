import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from evidence_machine_guard import violations


def test_a_local_run_counted_as_evidence_is_flagged():
    assert violations("K07 rerun ran locally on the Mac, counted as evidence")
    assert violations("walk evidence: run 123456 on the laptop suite")


def test_a_serverless_profile_run_passes():
    assert not violations("K07 rerun run 123456 on my-aws, evidence kept")
    assert not violations("notes without any counting claim ran locally")
