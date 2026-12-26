"""REQ-751: the data journey written for a use case names only the use case's own tables, and the docs show it with a flow chart.

Runs the writer (_write_full_text) and the markdown catalog. The must-fail case breaks the own-table scope the writer uses and shows
the same check rejects the leaked table.
"""
import pytest

from test_req751_data_journey import JOURNEY, _import_format, _written, markdown_catalog, portfolio, summary, make_obj, make_uc  # noqa: F401  (_import_format is the autouse fixture)
import json


def _journey_md(agent_ns, scope=None):
    if scope is not None:
        original = agent_ns["DatabricksInspire"]._uc_table_refs
        agent_ns["DatabricksInspire"]._uc_table_refs = lambda self, uc: scope
    try:
        uc = _written(agent_ns)
    finally:
        if scope is not None:
            agent_ns["DatabricksInspire"]._uc_table_refs = original
    grouped = portfolio()
    grouped["Sales"][0].update({"Data Journey": uc.get("Data Journey")})
    return uc, markdown_catalog(agent_ns, grouped, summary())[1]


def _own_tables_only(uc, md):
    used = {t for st in uc.get("Data Journey") or [] for t in st["tables"]}
    return bool(used) and "planted_unknown" not in used and "planted_unknown" not in md and "flowchart" in md


def test_journey_names_only_own_tables_in_the_docs(agent_ns):
    uc, md = _journey_md(agent_ns)
    assert _own_tables_only(uc, md)
    assert {t for st in uc["Data Journey"] for t in st["tables"]} == {"main.s.sales"}


def test_a_broken_own_table_scope_leaks_the_unknown_table(agent_ns):
    uc, md = _journey_md(agent_ns, scope=["main.s.sales", "main.s.planted_unknown"])
    assert not _own_tables_only(uc, md), "the check must reject a journey that names a table outside the use case"
