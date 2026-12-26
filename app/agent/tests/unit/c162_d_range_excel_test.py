import json

TABLE = "main.s.stores"
SCOPE = {TABLE: {"columns": ["franchiseID"], "rows": [{"column": "franchiseID", "op": ">=", "values": ["3000001"]}]}}


def _filters(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_TABLE_SCOPES", {})
    scopes = agent_ns["parse_table_scopes"](json.dumps(SCOPE))
    return agent_ns["use_case_data_filters"]({"Primary Table": TABLE, "Tables Involved": TABLE, "_data_filter_scopes": scopes})


def test_d_range_the_excel_cell_shows_the_bound_next_to_the_picks(agent_ns, monkeypatch):
    filters = _filters(agent_ns, monkeypatch)
    assert agent_ns["data_filter_cell"](filters, "franchiseID") == "≥ 3000001"


def test_d_range_the_use_case_data_filters_line_shows_column_and_bound(agent_ns, monkeypatch):
    filters = _filters(agent_ns, monkeypatch)
    assert agent_ns["data_filter_line"](filters) == "franchiseID: ≥ 3000001"
