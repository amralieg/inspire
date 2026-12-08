"""REQ-755 (c27): the agent and the App work together on provisional candidates. What the agent writes to __inspire_candidates
(INSPIRE_CANDIDATE_COLUMNS) must be exactly what the App route SELECTs, from the same table, so a rename on one side fails here."""
import os
import re

ROUTES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "backend", "lib", "candidateRoutes.js")


def _route_select():
    src = open(ROUTES, encoding="utf-8").read()
    m = re.search(r"SELECT\s+(.+?)\s+FROM\s+\$\{table\}", src, re.S)
    assert m, "candidateRoutes.js no longer has a SELECT ... FROM ${table}"
    table = re.search(r"const table = .*?\\`(\w+)\\`", src)
    return [c.strip() for c in m.group(1).split(",")], table.group(1) if table else None


def test_app_reads_exactly_the_columns_and_table_the_agent_writes(agent_ns):
    cols, table = _route_select()
    assert cols == [name for name, _kind in agent_ns["INSPIRE_CANDIDATE_COLUMNS"]]
    assert table == agent_ns["INSPIRE_CANDIDATE_TABLE"]
