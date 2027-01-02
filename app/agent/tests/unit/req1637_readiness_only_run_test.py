import os
import re
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import _agentload  # noqa: E402

LIB = os.path.join(HERE, "..", "..", "agent", "inspire_lib.py")


@pytest.fixture(scope="module")
def agent_ns():
    with open(LIB, encoding="utf-8") as fh:
        return _agentload._exec_agent(_agentload.strip_magic_lines(fh.read()), LIB)


def readiness_only_sentence(agent_ns):
    prompt = agent_ns["DatabricksInspire"]._IMPLEMENT_FILL_PROMPT
    start = prompt.index("run the notebook with only that step")
    return prompt[start:prompt.index("Each round has", start)]


def test_a_readiness_only_run_must_return_the_stopped_outcome(agent_ns):
    sentence = readiness_only_sentence(agent_ns)
    assert re.search(r"status 'stopped'", sentence), sentence
    assert "stop_reason" in sentence and "'readiness_only'" in sentence, sentence

