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
