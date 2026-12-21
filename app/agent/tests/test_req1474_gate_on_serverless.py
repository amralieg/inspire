"""REQ-1474 (ALREADY-ON-DEV): the per-merge gate runs on serverless profiles, never my-adp, and fails when any suite fails."""
import importlib.util
import os

import pytest

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
spec = importlib.util.spec_from_file_location("serverless_ci_req1474", os.path.join(SCRIPTS, "serverless_ci.py"))
ci = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ci)


def test_gate_default_covers_the_four_suites_over_three_serverless_profiles_without_my_adp():
    assert set(ci.GATE_SUITES) == {"py", "backend", "shell", "frontend"}
    assert "my-adp" not in ci.GATE_PROFILES and len(ci.GATE_PROFILES) == 3
    assert ci.GATE_PY_SHARDS == 4


def test_gate_refuses_my_adp_and_empty_profiles():
    for bad in ("my-aws,my-adp", "my-adp", ""):
        with pytest.raises(ValueError, match="refused"):
            ci.gate_profiles(bad)
    assert ci.gate_profiles("my-aws,my-uae") == ["my-aws", "my-uae"]
