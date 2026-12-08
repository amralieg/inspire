import copy

import shell_core

PAGE = {"title": "Price-loss desk", "layout": "decision_queue", "records": {"label_title": "Discount"},
        "kpis": [{"id": "loss", "label": "Margin lost"}], "filters": [{"label": "Region"}],
        "statuses": [{"label": "Keep", "status": "done"}, {"label": "Stop", "status": "dismissed"}]}


def _steps(page=PAGE):
    tour, _ = shell_core.fit_tour(copy.deepcopy(page))
    return {s["anchor"]: s for s in tour["steps"]["English"]}


def test_req014_tour_explains_actions_side_panel_and_choices():
    """REQ-014: the tour covers every part of the page, and the actions stop says what the side panel and the choices are."""
    steps = _steps()
    assert set(shell_core.tour_anchors(PAGE)) <= set(steps), "a part of the page has no tour stop"
    actions = steps["actions"]["text"].lower()
    assert "side panel" in actions and "choice" in actions
    assert "Keep" in steps["actions"]["text"], "the actions stop names the page's own choices"
    assert "bulk" in steps and "filters" in steps and "top_record" in steps, "many-at-once, filters and where to start have a stop"
    for step in steps.values():
        assert step["title"].strip() and step["text"].strip(), f"{step['anchor']} has no words"


def test_req014_a_written_tour_that_skips_a_part_or_the_side_panel_is_not_fit_to_ship():
    tour, _ = shell_core.fit_tour(copy.deepcopy(PAGE))
    rows = tour["steps"]["English"]
    assert shell_core.tour_build_problems(PAGE, tour) == []
    gap = {"steps": {"English": [s for s in rows if s["anchor"] != "records"]}}
    assert any("records has no step" in p for p in shell_core.tour_build_problems(PAGE, gap))
    vague = {"steps": {"English": [dict(s, text="Click here to act.") if s["anchor"] == "actions" else s for s in rows]}}
    assert any("does not name side panel, choice" in p for p in shell_core.tour_build_problems(PAGE, vague))
