import copy
import json
import re
import types
from pathlib import Path

import pytest

NOTEBOOK = Path(__file__).resolve().parents[1] / "agent" / "dbx_inspire_ai_agent.ipynb"
PLACEHOLDER = "a data value"
CORE = [{"name": "group_by", "type": "text", "default": "all", "allowed": "all or column names", "label": "Data groups"},
        {"name": "k_max", "type": "text", "default": "", "allowed": "whole number, 1 to 10", "label": "Clusters"}]
FILL = [{"name": "group_by", "type": "text", "default": PLACEHOLDER, "allowed": "all or column names", "label": "Data groups"},
        {"name": "k_max", "type": "text", "default": PLACEHOLDER, "allowed": "whole number, 1 to 10", "label": "Clusters"}]


def _source():
    cells = json.loads(NOTEBOOK.read_text())["cells"]
    text = "\n".join("".join(c["source"]) for c in cells if c.get("cell_type") == "code")
    found = re.search(r"^def implement_placeholder_default\(.*?(?=^\S)", text, re.MULTILINE | re.DOTALL)
    assert found, "implement_placeholder_default is in the notebook"
    return found.group(0)


def _planted(agent_ns, old, new):
    src = _source()
    assert old in src
    ns = dict(agent_ns)
    exec(compile(src.replace(old, new), "<req263-planted>", "exec"), ns)
    ns["normalize_genie_fill_widgets"] = types.FunctionType(agent_ns["normalize_genie_fill_widgets"].__code__, ns)
    return ns


def _run_defaults(ns):
    fill = {"widgets": copy.deepcopy(FILL), "summary": "built"}
    ns["normalize_genie_fill_widgets"](fill, CORE)
    return {w["name"]: w["default"] for w in fill["widgets"]}


def _no_placeholder_and_whole_data(ns):
    defaults = _run_defaults(ns)
    whole = ns["implement_placeholder_default"]("group_by", PLACEHOLDER, "")
    return all(PLACEHOLDER not in str(v) for v in defaults.values()) and defaults["group_by"] == "all" and whole == "all"


def test_req263_must_keep_the_placeholder_never_reaches_a_run_and_whole_data_is_all(agent_ns):
    assert _run_defaults(agent_ns) == {"group_by": "all", "k_max": "1"}
    assert _no_placeholder_and_whole_data(agent_ns)


@pytest.mark.parametrize("old,new", [
    ("if planned and not inspire_is_redacted(planned):", "if planned:"),
    ("    if name == INSPIRE_GROUP_BY:\n        return INSPIRE_SETTING_ALL\n", ""),
])
def test_req263_must_fail_a_planted_default_that_lets_the_placeholder_through_is_caught(agent_ns, old, new):
    assert not _no_placeholder_and_whole_data(_planted(agent_ns, old, new))
