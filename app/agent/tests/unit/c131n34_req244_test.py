"""REQ-244: the saved Data Filters record dropped a numeric row filter (franchiseID >= 3000001). The agent keeps the bound with its column, op and value."""
import json

TABLE = "main.s.stores"
SCOPE = {TABLE: {"columns": ["franchiseID"], "rows": [{"column": "franchiseID", "op": ">=", "values": ["3000001"]}]}}


def test_a_numeric_row_filter_is_kept_in_the_use_case_data_filters(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_TABLE_SCOPES", {})
    scopes = agent_ns["parse_table_scopes"](json.dumps(SCOPE))
    uc = {"Primary Table": TABLE, "Tables Involved": TABLE, "_data_filter_scopes": scopes}
    got = agent_ns["use_case_data_filters"](uc)
    assert len(got) == 1, "the bound is listed, not dropped"
    column, table, op, values = got[0]
    assert (column, table) == ("franchiseID", TABLE) and "3000001" in [str(v) for v in values]


def test_the_bound_does_not_leak_to_a_table_without_it(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_TABLE_SCOPES", {})
    scopes = agent_ns["parse_table_scopes"](json.dumps(SCOPE))
    uc = {"Primary Table": "main.s.other", "Tables Involved": "main.s.other", "_data_filter_scopes": scopes}
    assert agent_ns["use_case_data_filters"](uc) == []
