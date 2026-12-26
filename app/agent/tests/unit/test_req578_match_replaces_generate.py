"""REQ-578 (Amr 28 Nov): the agent drops the Generate operation entirely and replaces it with Match; a match is 100% only when every kept
piece is backed by named table and columns at high confidence, else it declares matched / not matched / missing.
The guards run the real agent namespace (must-keep). A planted regression in a fresh namespace (Generate offered again; an accept step
that calls everything full) is caught by the same guards (must-fail)."""
import os
import sys

import pytest

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from c33_match_test import _decision, _piece, _report  # noqa: E402

GENERATE = "Generate Use Cases"


def guard_operations(ns):
    assert tuple(ns["INSPIRE_OPERATIONS"]) == ("Discover Use Cases", "Match Use Cases", "Implement Use Cases")
    assert ns["inspire_require_owned_operation"]("Match Use Cases") == "Match Use Cases"
    with pytest.raises(ValueError):
        ns["inspire_require_owned_operation"](GENERATE)


def guard_declares(ns):
    report = _report(_piece(1, confidence=90), _piece(2, status="partial", confidence=60, gap="no dates"),
                     _piece(3, status="missing", confidence=0, evidence=[], gap="no churn flag"))
    out = ns["inspire_match_accept"](report, [])
    assert out["verdict"] != "full", "partial and missing pieces must not read as a full match"
    assert {p["piece_no"]: p["status"] for p in out["pieces"]} == {1: "matched", 2: "partial", 3: "missing"}
    kept = ns["inspire_match_accept"](report, [_decision(2, "drop", 1), _decision(3, "drop", 2)])
    assert kept["verdict"] == "full" and [d["piece_no"] for d in kept["dropped"]] == [2, 3]


def test_must_keep_generate_is_gone_and_match_is_offered(agent_ns):
    guard_operations(agent_ns)


def test_must_keep_a_match_declares_matched_partial_missing_and_never_calls_unsupported_full(agent_ns):
    guard_declares(agent_ns)


def test_must_fail_generate_offered_again_is_caught(fresh_ns):
    fresh_ns["INSPIRE_NOTEBOOK_OPERATIONS"] = fresh_ns["INSPIRE_NOTEBOOK_OPERATIONS"] + (GENERATE,)
    with pytest.raises(pytest.fail.Exception):
        guard_operations(fresh_ns)


def test_must_fail_an_accept_that_calls_everything_full_is_caught(fresh_ns):
    real = fresh_ns["inspire_match_accept"]
    fresh_ns["inspire_match_accept"] = lambda report, decisions: {**real(report, decisions), "verdict": "full"}
    with pytest.raises(AssertionError):
        guard_declares(fresh_ns)
