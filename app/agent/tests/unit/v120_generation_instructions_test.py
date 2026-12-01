import json
import logging
import os
import re
import string
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from _agentload import agent_source, load_agent_namespace

HEADER = ("### USER INSTRUCTIONS: MUST BE FOLLOWED AT ALL TIMES WHEN YOU DISCOVER THE USE CASES. "
          "A use case that breaks them is wrong and must not be produced or kept.")
RAW = "Only find use cases for Brand A. Never use the archive tables."
SENTINEL = "*(No additional generation instructions provided)*"
BOB = "BEST_OF_BEST_SCORING_PROMPT"


@pytest.fixture(scope="module")
def ns():
    return load_agent_namespace()


class _FakeAgent:
    def __init__(self, responses):
        self.responses = list(responses)
        self.calls = []

    def run_worker(self, **kwargs):
        self.calls.append(kwargs)
        item = self.responses.pop(0) if self.responses else ""
        if isinstance(item, Exception):
            raise item
        return item


class _Harness:
    def __init__(self, ns, raw="", parsed=None, responses=()):
        self.logger = logging.getLogger("v120_generation_instructions_test")
        self.user_generation_instructions = raw
        self.parsed_generation_instructions = parsed if parsed is not None else {}
        self.business_name = "Example Business"
        self.user_strategic_goals = []
        self.ai_agent = _FakeAgent(responses)
        cls = ns["DatabricksInspire"]
        self.section = cls.__dict__["_get_generation_instruction_for_prompt"].__get__(self, _Harness)
        self.interpret = cls.__dict__["_interpret_generation_instructions"].__get__(self, _Harness)
        for name in ("_kind_catalog", "_kind_id_of", "_user_kind_directives"):
            setattr(self, name, cls.__dict__[name].__get__(self, _Harness))


STRUCTURED = {
    "goal_setting": {"has_goal": True, "goal_description": "Reduce unplanned losses across operations"},
    "table_joins": [{"left_table": "c.s.left_tbl", "right_table": "c.s.right_tbl", "join_columns": ["key_id"], "join_type": "left"}],
    "forced_techniques": [{"technique": "Gradient Boosting", "context": "for every classification use case"}],
    "table_ignores": [{"pattern": "tmp_*", "type": "prefix"}],
    "construct_exclusions": ["membership tier program"],
    "change_management_posture": "Conservative",
    "data_characteristics": {"c.s.events_tbl": "no labeled outcomes; monthly snapshots"},
    "per_prompt_instructions": {},
    "interpretation_status": "ok",
}


def _all_prompt_names(ns):
    return set(re.findall(r'_get_generation_instruction_for_prompt\(\s*"([A-Z_]+)"', agent_source()))


# sync REQ-613 f96eac6a0: the interpreter defaults/backfill (BEST_OF_BEST key, category mapping) were removed; the tests of them are deleted.
def test_d1_11_structured_directives_reach_the_generation_prompt(ns):
    # sync REQ-613 724d8492c: the prompt carries the user's verbatim text under the new header, never the parsed directives
    h = _Harness(ns, raw=RAW, parsed=dict(STRUCTURED))
    text = h.section("BASE_USE_CASE_GEN_PROMPT")
    assert text == HEADER + "\n\n" + RAW
    for absent in ("GOAL:", "TABLE JOIN:", "REQUIRED TECHNIQUE", "CONSTRUCTS THAT DO NOT EXIST", "CHANGE-MANAGEMENT POSTURE", "DATA CHARACTERISTIC", "IGNORE TABLES"):
        assert absent not in text, absent


def test_d1_11_each_prompt_gets_the_same_verbatim_text(ns):
    # sync REQ-613 f96eac6a0: no per-prompt category filtering any more; every prompt gets the verbatim text
    h = _Harness(ns, raw=RAW, parsed=dict(STRUCTURED))
    for name in ("FILTER_BUSINESS_TABLES_PROMPT", BOB, "SUMMARY_GEN_PROMPT"):
        text = h.section(name)
        assert text.startswith(HEADER) and RAW in text and "IGNORE TABLES" not in text, name


def test_d1_11_every_requested_prompt_gets_the_verbatim_section(ns):
    # sync REQ-613 724d8492c: replaces the category-mapping coverage test; every prompt that asks for the section gets it
    requested = _all_prompt_names(ns)
    assert requested and requested <= set(ns["PROMPT_TEMPLATES"])
    h = _Harness(ns, raw=RAW, parsed=dict(STRUCTURED))
    for name in requested:
        text = h.section(name)
        assert text.startswith(HEADER) and RAW in text, name


def test_instruction_only_output_is_the_verbatim_text(ns):
    # sync REQ-613 724d8492c: the per-prompt paraphrase is ignored; the output is the header plus the user's own words
    parsed = {"per_prompt_instructions": {"DOMAIN_FINDER_PROMPT": "Keep a dedicated domain for the goal."}, "interpretation_status": "ok"}
    h = _Harness(ns, raw="x", parsed=parsed)
    assert h.section("DOMAIN_FINDER_PROMPT") == HEADER + "\n\nx"


def test_no_directives_returns_the_unchanged_sentinel(ns):
    assert _Harness(ns, raw="", parsed={}).section("BASE_USE_CASE_GEN_PROMPT") == SENTINEL
    assert _Harness(ns, raw="", parsed={"per_prompt_instructions": {}}).section(BOB) == SENTINEL


def test_persisted_section_is_not_wrapped_twice(ns):
    # sync REQ-613 724d8492c: new header
    h = _Harness(ns, raw="x", parsed=dict(STRUCTURED))
    persisted = h.section("USE_CASE_GENIE_CODE_INSTRUCTION_GEN_PROMPT")
    restored = _Harness(ns, raw="", parsed={"per_prompt_instructions": {"USE_CASE_GENIE_CODE_INSTRUCTION_GEN_PROMPT": persisted}})
    again = restored.section("USE_CASE_GENIE_CODE_INSTRUCTION_GEN_PROMPT")
    assert again == persisted
    assert again.count(HEADER) == 1


def test_interpreter_failure_injects_raw_instructions_verbatim(ns):
    # sync REQ-613 724d8492c: new header
    raw = "Join c.s.a with c.s.b on k_id and never use the archive tables."
    h = _Harness(ns, raw=raw, responses=["not json at all", RuntimeError("endpoint down")])
    result = h.interpret()
    assert result["interpretation_status"] == "failed"
    assert len(h.ai_agent.calls) == 2
    text = h.section("BASE_USE_CASE_GEN_PROMPT")
    assert raw in text and text.startswith(HEADER)
    assert raw in h.section(BOB)


def test_empty_interpretation_injects_raw_instructions_verbatim(ns):
    raw = "Focus on whatever matters most to the board."
    reply = json.dumps({"per_prompt_instructions": {}, "goal_setting": {"has_goal": False}})
    h = _Harness(ns, raw=raw, responses=[reply])
    assert h.interpret()["interpretation_status"] == "empty"
    assert raw in h.section("COMBINED_VALUE_QUALITY_SCORE_PROMPT")


def test_uninterpreted_instructions_are_injected_verbatim(ns):
    raw = "Treat every table under the archive schema as out of scope."
    assert raw in _Harness(ns, raw=raw, parsed={}).section("USE_CASE_GENIE_CODE_INSTRUCTION_GEN_PROMPT")
    assert _Harness(ns, raw="", parsed={}).section("USE_CASE_GENIE_CODE_INSTRUCTION_GEN_PROMPT") == SENTINEL


def test_successful_interpretation_injects_raw_text_once_and_no_paraphrase(ns):
    # sync REQ-613 724d8492c: the raw text is now always injected (once); the parsed paraphrase never is
    raw = "RAW-USER-TEXT-MARKER prefer joins"
    parsed = dict(STRUCTURED, per_prompt_instructions={"BASE_USE_CASE_GEN_PROMPT": "PARAPHRASE-MUST-NOT-APPEAR"})
    text = _Harness(ns, raw=raw, parsed=parsed).section("BASE_USE_CASE_GEN_PROMPT")
    assert text.count("RAW-USER-TEXT-MARKER") == 1 and "PARAPHRASE-MUST-NOT-APPEAR" not in text
