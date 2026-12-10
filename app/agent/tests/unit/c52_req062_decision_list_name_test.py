"""REQ-062: a rebuild keeps the decision list, and a vibe that names "the decision list" finds it whatever the page titles it."""


def _page(layout: str) -> dict:
    return {"id": "uc", "title": "Merge duplicate customer records", "layout": layout,
            "records": {"dataset": "records", "title": "Most central customer records", "hint": "Each row starts with its record key.",
                        "columns": [{"column": "record_key", "label": "Record key", "format": "text"}]}}


ASK = {"ask": "Show the record key first on every row of the decision list."}


def test_req062_a_vibe_naming_the_decision_list_finds_a_list_with_its_own_title(agent_ns):
    seen = agent_ns["implement_page_seen"](_page("network_explorer"))
    keys, problem = agent_ns["implement_vibes_scope"](seen, ASK, "App page Merge duplicate customer records")
    assert problem == "" and keys == ["records"], (keys, problem)


def test_req062_a_page_with_no_decision_list_still_has_none_to_find(agent_ns):
    page = _page("network_explorer")
    page.pop("records")
    keys, problem = agent_ns["implement_vibes_scope"](agent_ns["implement_page_seen"](page), ASK, "App page X")
    assert keys == [] and problem.endswith("has no decision list")
