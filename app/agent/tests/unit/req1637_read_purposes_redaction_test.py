import ast
import os
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import _agentload  # noqa: E402

AGENT = os.path.join(HERE, "..", "..", "agent")
LIB = os.path.join(AGENT, "inspire_lib.py")
HISTORY = os.path.join(AGENT, "app_shell", "result_history.txt")


@pytest.fixture(scope="module")
def agent_ns():
    with open(LIB, encoding="utf-8") as fh:
        return _agentload._exec_agent(_agentload.strip_magic_lines(fh.read()), LIB)


def refusal_for(purpose):
    with open(HISTORY, encoding="utf-8") as fh:
        tree = ast.parse(fh.read())
    fn = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "inspire_read_source")
    fn.body = fn.body[:1]
    ns = {"INSPIRE_READ_PURPOSES": ("scoring", "training")}
    exec(compile(ast.Module([fn], []), HISTORY, "exec"), ns)
    with pytest.raises(ValueError) as err:
        ns["inspire_read_source"]("c.s.t", purpose=purpose)
    return str(err.value)


def test_the_two_valid_read_purposes_survive_the_error_redaction(agent_ns):
    seen = agent_ns["inspire_redact_text"](f"ValueError: {refusal_for('readiness')}", set(), "")
    assert "scoring" in seen and "training" in seen, seen
