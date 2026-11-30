"""SEC-01 W6 (Build side): the Build writes `sources` into inspire_app.json, the source tables the pages read and never the result table."""
import json

RESULT = "main.inspire.uc01_result"
SUMMARY = "main.inspire.uc01_summary"


def test_the_app_settings_list_the_source_tables_and_not_the_result_table(agent_ns):
    files = {"inspire_app.json": json.dumps({"auth": "sp"})}
    out = agent_ns["implement_app_mark_sources"](files, [RESULT, "main.s.orders", "main.s.customers", "main.s.orders", SUMMARY], [RESULT, SUMMARY])
    settings = json.loads(out["inspire_app.json"])
    assert settings["sources"] == ["main.s.customers", "main.s.orders"]
    assert agent_ns["implement_app_mark_sources"](files, [RESULT], [RESULT]) is files
    assert agent_ns["implement_app_mark_sources"]({}, ["main.s.orders"], []) == {}


def test_an_app_whose_pages_read_only_its_result_table_lists_its_scope_tables_as_sources(agent_ns):
    # RC6-APP-01: the walk's built App had `scope_sources` but no `sources`, so viewer_gate answered 403 on every route.
    scope = [{"table": "main.s.orders", "columns": ["id"]}, {"table": "main.s.customers", "columns": []}]
    files = {"inspire_app.json": json.dumps({"auth": "user", "scope_sources": scope})}
    out = agent_ns["implement_app_mark_sources"](files, [RESULT], [RESULT])
    assert json.loads(out["inspire_app.json"])["sources"] == ["main.s.customers", "main.s.orders"]
