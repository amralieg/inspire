"""REQ-753: a use case that matches no kind (no Use Case Kind, unknown or empty technique) still gets the full treatment in its docs: non-empty
serving, method and value-source lines, with no placeholder text."""
import re

import pytest

BLOCKED = pytest.mark.xfail(strict=True, reason="REQ-753 BLOCKED: v180_kinds_serve_test pins no kind => no About lines; needs a product decision")

ODD = {"No": "N01-U01", "Name": "Zorblax quantum lattice tuning", "Statement": "Tune the zorblax lattice", "Analytics Technique": ""}
DEEP = {"formula": "tickets_per_year * minutes_saved * cost_per_minute",
        "inputs": [{"name": "tickets_per_year", "value": 12000, "source": "data"}], "ramp": [0.25, 0.6, 1.0], "cost": 1,
        "low": 1, "expected": 2, "high": 3}
PLACEHOLDER = re.compile(r"not available|\bn/a\b|\btbd\b|\{[a-z_]+\}", re.I)


def _cases():
    return [dict(ODD), dict(ODD, **{"Use Case Kind": "no-such-kind"}), dict(ODD, **{"Analytics Technique": "Zorblax Folding"}),
            dict(ODD, **{"Deep Value": DEEP})]


@BLOCKED
def test_kind_lines_never_blank_for_unknown_kind(agent_ns):
    for uc in _cases():
        assert agent_ns["inspire_use_case_kind"](uc) is None
        lines = agent_ns["inspire_kind_lines"](uc)
        for field in agent_ns["INSPIRE_KIND_LINE_FIELDS"]:
            assert lines[field].strip(), (field, uc)
            assert not PLACEHOLDER.search(lines[field]), lines[field]


@BLOCKED
def test_docs_path_carries_all_three_lines(agent_ns):
    for uc in _cases():
        about = agent_ns["inspire_kind_about"](uc)
        assert len(about) == len(agent_ns["INSPIRE_KIND_LINES"]), about
        assert not any(PLACEHOLDER.search(line) for line in about)
