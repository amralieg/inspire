import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from _agentload import load_agent_namespace


@pytest.fixture(scope="module")
def ns():
    return load_agent_namespace()


def test_genie_spec_names_the_data_fact_for_a_one_value_measure(ns):
    cls = ns["DatabricksInspire"]
    spec = {"family": "F", "thresholds": ns["GENIE_READINESS_THRESHOLDS"]["F"]}
    self = type("S", (), {n: cls.__dict__[n] for n in cls.__dict__ if not n.startswith("__")})()
    text = cls._genie_threshold_text(self, spec)
    assert ns["GENIE_ONE_VALUE_RULE"] in text
    assert "holds one value" in text and "never the row scope" in text
