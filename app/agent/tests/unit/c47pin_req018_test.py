import copy

import shell_core

PAGE = {"title": "Price-loss desk", "layout": "decision_queue", "records": {"label_title": "Discount"},
        "kpis": [{"id": "loss_amt", "label": "Margin lost"}], "filters": [{"label": "Region"}],
        "statuses": [{"label": "Keep", "status": "done"}]}


def test_req018_tour_speaks_the_business_words_of_the_page_and_never_a_column_id():
    """REQ-018: every box in the user's own business terms: what to do, where to start, how to track."""
    tour, _ = shell_core.fit_tour(copy.deepcopy(PAGE))
    steps = {s["anchor"]: s for s in tour["steps"]["English"]}
    assert "Price-loss desk" in steps["decision"]["text"]
    assert "Margin lost" in steps["kpis"]["text"] and "loss_amt" not in steps["kpis"]["text"]
    assert "Region" in steps["filters"]["text"]
    assert "discount" in steps["records"]["text"].lower()
    for step in steps.values():
        raw = shell_core.TOUR_RAW.search(shell_core.TOUR_PLACEHOLDER.sub(" ", step["title"] + " " + step["text"]))
        assert not raw, f"{step['anchor']} shows a raw id {raw and raw.group(0)!r}"
    for anchor in ("todo", "top_record", "performance"):
        assert anchor in steps, f"no stop on {anchor}: what to do, where to start, how to track"


def test_req018_a_step_with_a_column_id_or_generic_text_is_rejected():
    kpis = {"loss_amt"}
    anchors = shell_core.tour_anchors(PAGE)
    raw = {"anchor": "kpis", "title": "Numbers", "text": "Watch total_loss_amt and `revenue`."}
    assert any("raw column id" in p for p in shell_core.tour_step_problems(raw, anchors, kpis))
    good = {"anchor": "kpis", "title": "Numbers", "text": "Watch Margin lost."}
    assert shell_core.tour_step_problems(good, anchors, kpis) == []
    tour, _ = shell_core.fit_tour(copy.deepcopy(PAGE))
    rows = [dict(s, text="Use the filters at the top.") if s["anchor"] == "filters" else s for s in tour["steps"]["English"]]
    assert any("generic" in p for p in shell_core.tour_build_problems(PAGE, {"steps": {"English": rows}}))
