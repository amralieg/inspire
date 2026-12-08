"""REQ-043: the Genie Agent must build (sqlglot pinned, shared env) and Ask Genie never ships Off without a reason."""
import json
import os
import re

import pytest

import shell_core

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def test_req043_the_build_pins_the_same_sqlglot_the_app_requirements_ship(agent_ns):
    with open(os.path.join(ROOT, "requirements.txt"), encoding="utf-8") as handle:
        pinned = re.search(r"^sqlglot==([\d.]+)$", handle.read(), re.M).group(1)
    assert agent_ns["INSPIRE_ASSET_WHEELS"]["sqlglot"] == pinned
    assert "sqlglot" in agent_ns["INSPIRE_APP_ASSET_WHEELS"], "the generated App carries sqlglot too"


def test_req043_every_use_case_build_requests_the_sqlglot_pin_before_it_parses_any_sql():
    from _nbload import AGENT_NB
    with open(AGENT_NB, encoding="utf-8") as handle:
        source = "".join("".join(c["source"]) + "\n" for c in json.load(handle)["cells"] if c["cell_type"] == "code")
    entry = source.split("    def _implement_one(self, target: dict) -> str:")[1].split("    def _implement_attempts(")[0]
    assert 0 < entry.find('self._require_asset_package("sqlglot"') < entry.find("self._implement_attempts(")


@pytest.mark.parametrize("holder, ok", [
    ({"genie": {"space_id": "01f0aa11bb22cc33"}}, True),
    ({"genie": None, "genie_note": "The Genie Agent could not be built."}, True),
    ({"genie": None}, False),
    ({"genie": None, "genie_note": "   "}, False),
    ({"genie": {"title": "no space"}}, False),
])
def test_req043_ask_genie_is_never_off_without_a_stated_reason(holder, ok):
    assert (shell_core.genie_problems(holder, "This page's") == []) is ok
