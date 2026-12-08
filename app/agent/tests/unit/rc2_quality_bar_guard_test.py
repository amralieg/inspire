"""REQ-165 guard: every agent sentence that counts the use cases meeting the quality bar comes from
DatabricksInspire._quality_bar_count_text, the twin of qualityBarCountText (same strings pinned in qualityBarGuard.test.mjs).
Fails on any source line that builds the count by hand ("N use cases meet the bar", "{meets} of {total} use cases meet ...")."""
import re
from pathlib import Path

NUM = r"(?:\d+|\{[^}]*\})"
HAND_BUILT = re.compile(rf"{NUM}\s+(?:of\s+{NUM}\s+)?(?:use cases?\s+)?(?:found\s+)?(?:that\s+)?meets?\s+(?:your|the)\b"
                        rf"|'use case'\)\}}\s+\{{'meets'|\bmeet the bar\b", re.I)
LIB = Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py"


def test_helper_wording_matches_the_frontend_helper(agent_ns):
    count_text = agent_ns["DatabricksInspire"]._quality_bar_count_text
    assert count_text(6, 3, "High") == "3 of 6 use cases meet your High bar"
    assert count_text(6, 3) == "3 of 6 use cases meet your quality bar"
    assert count_text(1, 1, "Good") == "1 of 1 use case meets your Good bar"
    assert count_text(1, 0, "Good") == "0 of 1 use case meets your Good bar"


def test_no_agent_line_writes_its_own_quality_bar_count():
    hits = [f"{n}: {line.strip()[:90]}" for n, line in enumerate(LIB.read_text(encoding="utf-8").splitlines(), 1)
            if not line.lstrip().startswith(("#", '"doc_')) and HAND_BUILT.search(line)]
    assert hits == [], "a quality-bar count sentence must come from _quality_bar_count_text"


def test_the_english_document_notice_templates_read_exactly_like_the_helper(agent_ns):
    # The three catalog templates ("doc_" lines, skipped by the scan above) carry the placeholders every curated language needs, so they
    # stay templates; this pins their English text to the helper's output word for word.
    english = agent_ns["TranslationService"].ENGLISH_TRANSLATIONS
    count_text = agent_ns["DatabricksInspire"]._quality_bar_count_text
    for mode in ("Good", "High", "Ultra High"):
        assert english["doc_fallback_notice"].format(total=6, mode=mode).startswith(count_text(6, 0, mode) + ".")
        assert english["doc_fallback_notice_one"].format(mode=mode).startswith(count_text(1, 0, mode) + ".")
        assert english["doc_bar_partial_notice"].format(meets=3, total=6, mode=mode).startswith(count_text(6, 3, mode) + ".")


def test_the_scan_catches_hand_built_phrasings():
    for bad in ('f"{meets} of {total} use cases meet the {mode} quality bar"', '"0 of 1 use case meets the Good quality bar"',
                "f\"{inspire_plural(len(x), 'use case')} {'meets' if n == 1 else 'meet'} the quality bar\"", 'f"{n} use cases meet the quality bar"'):
        assert HAND_BUILT.search(bad), bad
    assert not HAND_BUILT.search("None of these use cases meets the {mode} bar the user set")
