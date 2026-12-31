import os

import _agentload
from rc2_vibe_scoreboard_test import CHART, FILTER, PAGE_ID, SERVED_OK, UNTITLED, VIBE_CHART, VIBE_FILTER

SHIPPED = os.path.join(_agentload.ROOT, "agent", "inspire_generate.ipynb")
_NS = {}

PAGE = {"id": PAGE_ID, "title": "Franchise sales", "question": "How did each franchise sell in the last 30 days?",
        "charts": [CHART], "filters": [FILTER]}


def _shipped():
    if "ns" not in _NS:
        try:
            _NS["ns"] = _agentload.fresh_agent_namespace(SHIPPED)
        except RuntimeError as error:
            raise AssertionError(f"the shipped Implement notebook never runs the vibe scoreboard: {error}")
    return _NS["ns"]


def _scored(ns, ask, check, page, served):
    item = {"ask": ask, "check": check, "keep": False, "where": ""}
    return ns["implement_vibes_checked"](item, "app:page:" + PAGE_ID, page, {}, None, None, "App page " + PAGE_ID, ("bar",), None,
                                         served=served)


def test_a_rendered_franchise_chart_is_met_and_the_missing_franchise_filter_is_the_one_unmet_ask():
    ns = _shipped()
    chart = _scored(ns, VIBE_CHART, {"kind": "column", "value": "total sales"}, PAGE, {PAGE_ID: {}})
    filt = _scored(ns, VIBE_FILTER, {"kind": "filter", "value": "franchise"}, PAGE, {PAGE_ID: {}})
    assert chart[0] == "done", chart
    assert filt[0] == "missing" and "franchise" in filt[1], filt
    assert [status for status, _evidence in (chart, filt) if status != "done"] == ["missing"]


def test_a_served_franchise_filter_is_met_and_a_chart_that_is_not_there_stays_unmet():
    ns = _shipped()
    page = dict(PAGE, charts=[UNTITLED])
    assert _scored(ns, VIBE_CHART, {"kind": "column", "value": "total sales"}, page, SERVED_OK)[0] == "missing"
    assert _scored(ns, VIBE_FILTER, {"kind": "filter", "value": "franchise"}, page, SERVED_OK)[0] == "done"
