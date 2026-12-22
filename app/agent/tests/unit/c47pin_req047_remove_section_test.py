"""REQ-047 pin: a "Remove the X page/section" vibe removes it from the App nav and the page."""
from app_section_removal_test import FORECAST, _resolve


def test_req047_remove_page_turns_the_nav_item_off_and_remove_section_drops_the_section(agent_ns):
    assert _resolve(agent_ns, "Remove the Accuracy page") == (["performance"], ["Accuracy"], [], [])
    assert _resolve(agent_ns, "Remove the Performance page from the App", "decision_queue") == (["performance"], ["Performance"], [], [])
    assert _resolve(agent_ns, "Remove the small multiples", FORECAST) == ([], [], ["small_multiples"], [])
    page = {"charts": [{"id": "a", "section": "small_multiples"}]}
    assert agent_ns["implement_removed_section_uses"](page, ["small_multiples"]) == ["small_multiples"]


def test_req047_one_vibe_naming_several_pages_or_sections_removes_each(agent_ns):
    assert _resolve(agent_ns, "Remove the Accuracy and Runs pages") == (["performance", "runs"], ["Accuracy", "Runs"], [], [])
    assert _resolve(agent_ns, "Remove the Accuracy page, the small multiples and the Runs tab", FORECAST) == (
        ["performance", "runs"], ["Accuracy", "Runs"], ["small_multiples"], [])
    ids, _, _, notes = _resolve(agent_ns, "Remove the Accuracy page and the Impact page")
    assert ids == ["performance"] and len(notes) == 1 and "named Impact" in notes[0]
