"""REQ-536: the explanation headline is capped at 12 words, and a 100% flagged list splits Act now (top max(3, 20%)) from Review."""
import re
from pathlib import Path

ASSET = (Path(__file__).resolve().parents[2] / "agent" / "app_shell" / "result_history.txt").read_text()


def test_headline_is_capped_at_twelve_words_in_the_prompt_and_the_check():
    assert re.search(r"^INSPIRE_AI_HEADLINE_WORDS = 12$", ASSET, re.M)
    assert "at most {INSPIRE_AI_HEADLINE_WORDS} words" in ASSET
    assert "headline over {INSPIRE_AI_HEADLINE_WORDS} words" in ASSET


def test_a_fully_flagged_list_keeps_act_now_to_the_top_max_3_or_20_percent():
    assert re.search(r"^INSPIRE_FULL_SHARE_ACT_MIN, INSPIRE_FULL_SHARE_ACT_PERCENT = 3, 20$", ASSET, re.M)
    assert "max(INSPIRE_FULL_SHARE_ACT_MIN, -(-passed * INSPIRE_FULL_SHARE_ACT_PERCENT // 100))" in ASSET


def _asset_ns():
    ns = {}
    exec(compile(ASSET, "result_history", "exec"), ns)
    return ns


def test_a_fully_flagged_run_gives_act_now_the_top_max_3_or_20_percent_and_the_rest_watch():
    ns = _asset_ns()
    names = ns["INSPIRE_SHARE_NAMES"]
    cuts = lambda passed, shares: ns["inspire_share_cuts"]({"passed": passed, "shares": dict(zip(names, map(str, shares)))})
    assert cuts(100, [0.5, 0.5]) == (20, 100)
    assert cuts(10, [1.0, 0.0]) == (3, 10)
    assert cuts(100, [0.1, 0.2]) == (10, 30), "a run that does not flag every passing row keeps its own act-now count"


def test_the_headline_check_flags_a_headline_over_twelve_words():
    ns = _asset_ns()
    checks = ns["inspire_ai_checks"]({"categories": []})
    named = [c for c in checks if c[0] == "headline over 12 words"]
    assert len(named) == 1 and named[0][1].endswith("> 12")
