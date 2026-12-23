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
