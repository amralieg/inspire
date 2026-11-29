"""A07 G7f (REQ-587 G7, REQ-589): readers of a session's visible cards skip merged rows (merged_into set).

A merged duplicate stays in __inspire_usecases for lineage; the Phase E0 catalog drift check must report
only the visible cards. Fail-first acceptance test; the builder never edits it.
"""
import logging
import os
import re
import sys
import types

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from _agentload import load_agent_namespace  # noqa: E402


@pytest.fixture(scope="module")
def ns():
    return load_agent_namespace()


class Row(types.SimpleNamespace):
    def __getitem__(self, k):
        return getattr(self, k)


class FakeDF:
    def __init__(self, rows):
        self.rows = rows

    def collect(self):
        return list(self.rows)


class TrackingSpark:
    """Serves the tracking table like Delta: a statement that filters on merged_into drops the merged rows."""

    def __init__(self, rows, existing):
        self.rows, self.existing = rows, existing

    def sql(self, query, args=None):
        if "information_schema" in query:
            schemas = set((args or {}).values())
            return FakeDF([Row(table_schema=s, table_name=t) for (_c, s, t) in self.existing if s in schemas])
        rows = self.rows
        if re.search(r"merged_into", query):
            rows = [r for r in rows if not (r.merged_into or "")]
        return FakeDF(rows)


def test_merged_row_is_never_reported_as_drift(ns):
    rows = [
        Row(id="N01-U01", use_case="normal", tables_involved="main.shop.gone_a", merged_into=None),
        Row(id="N01-U02", use_case="merged", tables_involved="main.shop.gone_b", merged_into="N01-U01"),
    ]
    cls = ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.logger = logging.getLogger("a07_merged_readers")
    obj.processing_honesty = {}
    obj.data_loader = None
    obj._tracking_table_name = "main.inspire.__inspire_usecases"
    obj.spark = TrackingSpark(rows, existing=set())
    drifted = obj._phaseE0_catalog_drift_check(42)
    assert [d["id"] for d in drifted] == ["N01-U01"]
