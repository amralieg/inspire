"""REQ-022: the MVP build reads only the chosen columns and rows of the table a Data filter names, even when that table is not in the
use case's involved tables. Seam: implement_use_case_scopes (the scopes the build's run controls carry)."""
import pytest

from _agentload import fresh_agent_namespace

COLUMNS = {"cat.sch.sales": ["brand", "amount", "day", "store"], "cat.sch.stores": ["store", "region"]}


@pytest.fixture()
def ns():
    space = fresh_agent_namespace()
    space["INSPIRE_TABLE_SCOPES"].clear()
    return space


def _use_case(filters, roles=None):
    return {"No": "N01-U01", "_implement_data": {"filters": filters, "column_roles": roles or {}}}


def _scopes(ns, use_case, involved):
    return ns["implement_use_case_scopes"](use_case, involved, "", lambda table: COLUMNS.get(table, []))


def test_filter_on_table_outside_involved_scopes_that_table(ns):
    uc = _use_case([{"table": "cat.sch.sales", "column": "brand", "op": "in", "values": ["B1"]}], {"value": "cat.sch.sales.amount"})
    scopes = _scopes(ns, uc, ["cat.sch.stores"])
    key = ns["inspire_table_scope_key"]("cat.sch.sales")
    assert key in scopes
    assert "brand" in scopes[key]["where"] and "B1" in scopes[key]["where"]
    assert scopes[key]["columns"] == ["amount"]


def test_filter_with_two_part_involved_name_still_scopes(ns):
    uc = _use_case([{"table": "cat.sch.sales", "column": "brand", "op": "=", "values": ["B2"]}])
    scopes = _scopes(ns, uc, ["sch.sales"])
    key = ns["inspire_table_scope_key"]("cat.sch.sales")
    assert "B2" in scopes[key]["where"]
    assert scopes[key]["columns"] == COLUMNS["cat.sch.sales"]


def test_filter_on_involved_table_kept(ns):
    uc = _use_case([{"table": "cat.sch.sales", "column": "brand", "op": "in", "values": ["B1"]}])
    scopes = _scopes(ns, uc, ["cat.sch.sales", "cat.sch.stores"])
    key = ns["inspire_table_scope_key"]("cat.sch.sales")
    assert "B1" in scopes[key]["where"]
    assert ns["inspire_table_scope_key"]("cat.sch.stores") not in scopes


def test_filter_whose_columns_cannot_be_read_is_refused(ns):
    uc = _use_case([{"table": "cat.sch.gone", "column": "brand", "op": "in", "values": ["B1"]}])
    with pytest.raises(ValueError, match="every column"):
        _scopes(ns, uc, ["cat.sch.stores"])
