"""REQ-613: the user's Generation Instructions reach every use-case prompt verbatim, never as a paraphrase (H1'), the goal
filter judges against the verbatim text whenever instructions exist (H3'), and the label rename runs without a filter (G9')."""
import logging
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from _agentload import load_agent_namespace

RAW = "Only find use cases applicable to Brand A. Ignore tables named tmp_*."
HEADER = ("USER INSTRUCTIONS: MUST BE FOLLOWED AT ALL TIMES WHEN YOU DISCOVER THE USE CASES. "
          "A use case that breaks them is wrong and must not be produced or kept.")
PARAPHRASE = "PARAPHRASE-MUST-NOT-APPEAR"
PARSED = {"interpretation_status": "ok", "per_prompt_instructions": {"BASE_USE_CASE_GEN_PROMPT": PARAPHRASE},
          "goal_setting": {"has_goal": True, "goal_description": "PARSED-GOAL-TEXT"},
          "table_ignores": [{"pattern": "tmp_*", "type": "prefix"}],
          "forced_techniques": [{"technique": "PARSED-TECHNIQUE"}]}
PROMPTS = ("BASE_USE_CASE_GEN_PROMPT", "COMBINED_VALUE_QUALITY_SCORE_PROMPT", "BEST_OF_BEST_SCORING_PROMPT", "REVIEW_USE_CASES_PROMPT",
           "ULTRA_HIGH_ELITE_JUDGE_PROMPT", "USE_CASE_FULL_TEXT_PROMPT", "FILTER_BUSINESS_TABLES_PROMPT")


@pytest.fixture(scope="module")
def ns():
    return load_agent_namespace()


class _Agent:
    def __init__(self, reply=""):
        self.calls, self.reply, self.prompt_templates = [], reply, {}

    def run_worker(self, **kwargs):
        self.calls.append(kwargs)
        return self.reply(kwargs) if callable(self.reply) else self.reply


class _Harness:
    def __init__(self, ns, raw=RAW, parsed=None, reply=""):
        self.logger = logging.getLogger("req613")
        self.user_generation_instructions = raw
        self.parsed_generation_instructions = dict(PARSED if parsed is None else parsed)
        self.ai_agent = _Agent(reply)
        self.ns = ns
        cls = ns["DatabricksInspire"]
        for name in ("_get_generation_instruction_for_prompt", "_filter_use_cases_by_goal_alignment", "_prompt_overhead_chars",
                     "_score_with_split_retry", "_scoring_task_timeout", "_kind_catalog", "_kind_id_of", "_user_kind_directives"):
            if name in cls.__dict__:
                setattr(self, name, cls.__dict__[name].__get__(self, _Harness))
        self._log_funnel_stage = lambda *a, **k: None


@pytest.mark.parametrize("prompt", PROMPTS)
def test_h1_verbatim_text_under_one_header_and_no_paraphrase(ns, prompt):
    text = _Harness(ns)._get_generation_instruction_for_prompt(prompt)
    assert HEADER in text and RAW in text
    for leaked in (PARAPHRASE, "PARSED-GOAL-TEXT", "PARSED-TECHNIQUE", "IGNORE TABLES"):
        assert leaked not in text


def test_h1_rename_and_translate_prompts_carry_the_section(ns):
    templates = ns["PROMPT_TEMPLATES"]
    for name in ("DATA_FILTER_LABEL_RENAME_PROMPT", "USE_CASE_TRANSLATE_PROMPT", "GOAL_ALIGNMENT_FILTER_PROMPT"):
        assert "{generation_instructions_section}" in templates[name], name


def _ucs():
    return [{"No": f"U{i}", "Name": f"Case {i}", "Description": "d"} for i in range(1, 4)]


def test_h3_goal_filter_runs_without_a_parsed_goal_and_judges_the_verbatim_text(ns):
    h = _Harness(ns, parsed={"interpretation_status": "ok"},
                 reply=lambda kw: "U1,YES\nU2,NO\nU3,YES")
    kept = h._filter_use_cases_by_goal_alignment(_ucs())
    assert [u["No"] for u in kept] == ["U1", "U3"]
    section = h.ai_agent.calls[0]["prompt_vars"]["generation_instructions_section"]
    assert RAW in section and HEADER in section


def test_h3_goal_filter_is_skipped_only_when_instructions_are_empty(ns):
    h = _Harness(ns, raw="", parsed={"interpretation_status": "empty"})
    assert h._filter_use_cases_by_goal_alignment(_ucs()) == _ucs()
    assert h.ai_agent.calls == []


def _rename(ns, label, scopes):
    ucs = [{"No": "U1", "Name": "Detect Fraud", "Primary Table": "c.s.filtered_t"}, {"No": "U2", "Name": "Predict Churn", "Primary Table": "c.s.other_t"}]
    calls = []
    ns["ensure_data_filter_labels"](ucs, lambda uc: [], label, scopes, reask=lambda misses: calls.append([m["No"] for m in misses]) or [None] * len(misses))
    return calls


def test_g9_label_without_filter_renames_every_use_case(ns):
    assert _rename(ns, "Brand A", {}) == [["U1", "U2"]]


def test_g9_label_with_filter_renames_only_filtered_table_use_cases(ns):
    key = ns["inspire_table_scope_key"]("c.s.filtered_t")
    assert _rename(ns, "Brand A", {key: {"rows": "brand = 'A'"}}) == [["U1"]]


def test_g9_empty_label_renames_nothing(ns):
    assert _rename(ns, "", {}) == []
