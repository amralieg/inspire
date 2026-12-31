from rc2_rebuild_as_is_test import *  # noqa: F401,F403
from rc2_rebuild_as_is_test import ASK, NAMED_PAGE, _ids
from v167_untargeted_guard_test import V3, _Runner, _copy, _page_inspire

TABLE_COLUMNS = [
    {"column": "forecast_date", "label": "Forecast date", "format": "date"},
    {"column": "likely_cause", "label": "Likely cause"},
    {"column": "work_status", "label": "Work status"},
]


def test_an_as_is_rebuild_that_drops_table_columns_gets_them_back(agent_ns, tmp_path):
    built = dict(_copy(V3), records=dict(V3["records"], columns=TABLE_COLUMNS))
    dropped = dict(_copy(built), records=dict(built["records"], columns=TABLE_COLUMNS[:1]))
    inst, context, deployed, deploy = _page_inspire(agent_ns, tmp_path, prior=built, ask_text=ASK, splits={ASK: [dict(NAMED_PAGE)]})
    inst._implement_page_spec(context, _Runner([dropped]), "app", deploy)
    [page] = deployed
    assert [c["column"] for c in page["records"]["columns"]] == [c["column"] for c in TABLE_COLUMNS], page["records"]
    assert _ids(page["kpis"]) == _ids(V3["kpis"])

# Row-named must-fail / must-keep pair (c139g04): the deployed page after "Rebuild the MVP as is" when Genie drops 5 elements.
from rc2_rebuild_as_is_test import ASK, DROPPED, NAMED_PAGE, V3, _Runner, _ids, _page_inspire  # noqa: E402


def _deployed_after_as_is_rebuild(agent_ns, tmp_path):
    inst, context, deployed, deploy = _page_inspire(agent_ns, tmp_path, ask_text=ASK, splits={ASK: [dict(NAMED_PAGE)]})
    inst._implement_page_spec(context, _Runner([DROPPED]), "app", deploy)
    [page] = deployed
    return page


def test_req186_must_keep_every_v4_element_after_an_as_is_rebuild(agent_ns, tmp_path):
    page = _deployed_after_as_is_rebuild(agent_ns, tmp_path)
    assert (_ids(page["kpis"]), _ids(page["charts"]), _ids(page["filters"])) == (
        _ids(V3["kpis"]), _ids(V3["charts"]), _ids(V3["filters"])), page


def test_req186_must_fail_when_the_as_is_ask_is_not_read_as_keep(agent_ns, tmp_path, monkeypatch):
    # planted mutation: the as-is normalisation is a no-op, so nothing is put back and the dropped elements stay dropped
    monkeypatch.setitem(agent_ns, "implement_vibes_as_is_ask", lambda ask: ask)
    page = _deployed_after_as_is_rebuild(agent_ns, tmp_path)
    assert (_ids(page["kpis"]), _ids(page["charts"]), _ids(page["filters"])) != (
        _ids(V3["kpis"]), _ids(V3["charts"]), _ids(V3["filters"])), \
        "mutated code path still restored every element: the test cannot catch a dropped as-is restore"
