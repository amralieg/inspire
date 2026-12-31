"""REQ-242: Data Filters and the filter label were dropped when Discover read samples.* through the copy path. The copy path is gone (samples are
read in place), so the scope of a samples table is the same Table Scope as any other table: parsed once, kept on the use case, and listed as its
Data Filters. A filter on another table never leaks in."""
import json

SAMPLE = "samples.bakehouse.sales_franchises"
OTHER = "main.s.orders"
SCOPE = {SAMPLE: {"columns": ["franchiseID", "brand_name"], "label": "Alpha",
                  "rows": [{"column": "brand_name", "op": "in", "values": ["Alpha"]}]}}


def test_a_samples_table_filter_is_kept_as_the_use_case_data_filter(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_TABLE_SCOPES", {})
    scopes = agent_ns["parse_table_scopes"](json.dumps(SCOPE))
    assert scopes, "the samples table scope parses"
    uc = {"Primary Table": SAMPLE, "Tables Involved": SAMPLE, "_data_filter_scopes": scopes}
    got = agent_ns["use_case_data_filters"](uc)
    assert [(c, t) for c, t, _op, _v in got] == [("brand_name", SAMPLE)]
    assert got[0][3] == ["Alpha"]


def test_a_use_case_over_another_table_gets_no_samples_filter(agent_ns, monkeypatch):
    monkeypatch.setitem(agent_ns, "INSPIRE_TABLE_SCOPES", {})
    scopes = agent_ns["parse_table_scopes"](json.dumps(SCOPE))
    uc = {"Primary Table": OTHER, "Tables Involved": OTHER, "_data_filter_scopes": scopes}
    assert agent_ns["use_case_data_filters"](uc) == []
