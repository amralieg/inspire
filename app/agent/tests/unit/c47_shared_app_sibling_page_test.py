import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql  # noqa: E402

DB = "main.inspire"
C_OUT = "main.inspire.c_out"
SOURCE = "main.s.orders"
COLUMNS = {C_OUT: ["record_key", "value"], SOURCE: ["order_id"]}


def _page(uc, out, sql):
    return {"id": uc.lower(), "use_case_id": uc, "result_table": out, "datasets": [{"name": "records", "sql": sql}]}


def test_the_result_tables_companions_are_read_as_is_and_get_no_scope_view(agent_ns):
    companions = [f"{C_OUT}__segments", f"{C_OUT}__assign", f"{C_OUT}__migration"]
    sql = " UNION ALL ".join(f"SELECT * FROM {t}" for t in companions) + f" UNION ALL SELECT order_id FROM {SOURCE}"
    pages = [_page("UC-C", C_OUT, sql)]
    cols = dict(COLUMNS, **{t: ["segment_id"] for t in companions})
    scopes = agent_ns["implement_app_read_scopes_for_pages"](pages, {}, (C_OUT,), lambda t: cols.get(t, []), DB, "UC-C")
    assert [e["table"] for e in scopes.values()] == [SOURCE], scopes
    for entry in scopes.values():
        entry["ready"] = True
    done = agent_ns["scope_app_pages"](pages, pages[0], scopes)
    assert all(shell_sql.reads_table(done[0]["datasets"][0]["sql"], t) for t in companions)
    assert agent_ns["implement_app_raw_reads"](done, scopes, (C_OUT,)) == []
