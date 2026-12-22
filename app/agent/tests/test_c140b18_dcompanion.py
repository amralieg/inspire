"""D-COMPANION (REQ-250): one allowed list serves the App fit check and the Genie SQL check. The Genie Agent may read the use case's own result
companions and never another use case's. Each rule runs on the real code (must-keep) and on planted mutants (must-fail)."""
import json

import pytest

RESULT, OTHER, SOURCE = "main.s.uc_one", "main.s.uc_two", "main.s.orders"


def _space(table):
    sql = f"SELECT * FROM {table}"
    return json.dumps({"data_sources": {"tables": [{"identifier": table}]},
                       "config": {"sample_questions": [{"question": ["q"]}]},
                       "instructions": {"example_question_sqls": [{"question": ["q"], "sql": [sql]}]}})


def _check(ns, reads):
    own = ns["implement_app_result_reads"](RESULT)[1]
    other = ns["implement_app_result_reads"](OTHER)[1]
    allowed = reads([SOURCE], RESULT)
    assert ns["_implement_unknown_tables"]([f"SELECT * FROM {own}"], allowed) == [], "the App fit check accepts its own companion"
    assert ns["_implement_unknown_tables"]([f"SELECT * FROM {other}"], allowed) == [other], "the App fit check refuses another use case's companion"
    genie = ns["implement_genie_allowed"](allowed)
    outside = lambda table: [e for e in ns["normalize_genie_space"](_space(table), genie)[3] if "outside this use case" in e]
    assert outside(own) == [], "the Genie Agent may read its own companion"
    assert outside(other), "the Genie Agent may not read another use case's companion"


def test_dcompanion_must_keep_own_companions_allowed_and_others_refused(agent_ns):
    _check(agent_ns, agent_ns["implement_use_case_reads"])


def test_dcompanion_must_fail_planted_mutants_are_caught(agent_ns):
    ns = agent_ns
    without = lambda allowed, result: list(allowed or ())
    everyone = lambda allowed, result: list(allowed or ()) + ns["implement_app_result_reads"](RESULT) + ns["implement_app_result_reads"](OTHER)
    for mutant in (without, everyone):
        with pytest.raises((AssertionError, pytest.fail.Exception)):
            _check(ns, mutant)
