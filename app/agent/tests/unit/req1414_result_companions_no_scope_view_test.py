# REQ-1414 (fix f72623785, REQ-1233): a user-authorization App must not give the result table's companions (__segments, __assign,
# __migration) App-owned scope views: the page check refused the card dataset every round. Companions are read as is; real sources still get a view.
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shell_sql  # noqa: E402,F401  (c47 module puts the app_shell server on sys.path)
from c47_shared_app_sibling_page_test import C_OUT, COLUMNS, DB, SOURCE, _page  # noqa: E402


def _scopes(agent_ns, companions):
    sql = " UNION ALL ".join(f"SELECT * FROM {t}" for t in companions) + f" UNION ALL SELECT order_id FROM {SOURCE}"
    pages = [_page("UC-C", C_OUT, sql)]
    cols = dict(COLUMNS, **{t: ["segment_id"] for t in companions})
    return pages, agent_ns["implement_app_read_scopes_for_pages"](pages, {}, (C_OUT,), lambda t: cols.get(t, []), DB, "UC-C")


def test_req1414_companions_get_no_scope_view(agent_ns):
    companions = [f"{C_OUT}__segments", f"{C_OUT}__assign", f"{C_OUT}__migration"]
    pages, scopes = _scopes(agent_ns, companions)
    assert [e["table"] for e in scopes.values()] == [SOURCE], scopes
    for entry in scopes.values():
        entry["ready"] = True
    done = agent_ns["scope_app_pages"](pages, pages[0], scopes)
    assert all(shell_sql.reads_table(done[0]["datasets"][0]["sql"], t) for t in companions)
    assert agent_ns["implement_app_raw_reads"](done, scopes, (C_OUT,)) == []


def test_req1414_must_keep_a_real_source_still_gets_a_scope_view(agent_ns):
    pages, scopes = _scopes(agent_ns, [f"{C_OUT}__segments"])
    assert SOURCE in [e["table"] for e in scopes.values()]
    assert f"{C_OUT}__segments" not in [e["table"] for e in scopes.values()]
