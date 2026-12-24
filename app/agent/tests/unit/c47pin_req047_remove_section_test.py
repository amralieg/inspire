"""REQ-047 pin: a "Remove the X page/section" vibe removes it from the App nav and the page."""
from app_section_removal_test import FORECAST, _resolve


def test_req047_remove_page_turns_the_nav_item_off_and_remove_section_drops_the_section(agent_ns):
    assert _resolve(agent_ns, "Remove the Accuracy page") == (["performance"], ["Accuracy"], [], [])
    assert _resolve(agent_ns, "Remove the Performance page from the App", "decision_queue") == (["performance"], ["Performance"], [], [])
    assert _resolve(agent_ns, "Remove the small multiples", FORECAST) == ([], [], ["small_multiples"], [])
    page = {"charts": [{"id": "a", "section": "small_multiples"}]}
    assert agent_ns["implement_removed_section_uses"](page, ["small_multiples"]) == ["small_multiples"]


def test_req047_every_phrasing_of_a_page_removal_turns_the_nav_item_off(agent_ns):
    for text in ("Remove the Accuracy page from the nav", "Remove the Accuracy page from the nav and the page", "Remove the Accuracy tab from the App's navigation",
                 "Get rid of the Accuracy page and its nav item", "Remove the Accuracy nav item", "Remove the Accuracy menu", "Remove the Accuracy page entirely",
                 "Remove the 'Accuracy' page", "Remove the Accuracy page, please"):
        assert _resolve(agent_ns, text) == (["performance"], ["Accuracy"], [], []), text


def test_req047_one_ask_naming_several_pages_removes_each(agent_ns):
    for text in ("Remove the Accuracy and Runs pages", "Remove the Accuracy page and the Runs page", "Remove Accuracy, Runs"):
        assert _resolve(agent_ns, text) == (["performance", "runs"], ["Accuracy", "Runs"], [], []), text
