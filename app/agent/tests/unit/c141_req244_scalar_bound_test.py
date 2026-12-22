import json

TABLE = "main.s.stores"


def scopes_with(values, agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_TABLE_SCOPES", {})
    row = {"column": "franchiseID", "op": ">=", "values": values}
    return agent_ns["parse_table_scopes"](json.dumps({TABLE: {"columns": ["franchiseID"], "rows": [row]}}))


def test_a_bound_written_as_one_number_is_kept_in_the_data_filters(agent_ns, monkeypatch):
    for values in (3000001, "3000001"):
        scopes = scopes_with(values, agent_ns, monkeypatch)
        uc = {"Primary Table": TABLE, "Tables Involved": TABLE, "_data_filter_scopes": scopes}
        assert agent_ns["use_case_data_filters"](uc) == [("franchiseID", TABLE, ">=", ["3000001"])], values


def test_a_list_bound_is_unchanged(agent_ns, monkeypatch):
    scopes = scopes_with(["3000001"], agent_ns, monkeypatch)
    uc = {"Primary Table": TABLE, "Tables Involved": TABLE, "_data_filter_scopes": scopes}
    assert agent_ns["use_case_data_filters"](uc) == [("franchiseID", TABLE, ">=", ["3000001"])]
