# C47-CUJ-C-F17: a use case built into an App that already holds another use case's page must leave that page's reads as its own build
# wrote them. The sibling page reads its result table as is (the one table that keeps earlier runs, which a compare KPI needs) and
# views it already reads are App-owned; only this build's own tag and this build's new sources get scope views.
import copy
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql  # noqa: E402

DB = "main.inspire"
A_OUT = "main.inspire.a_out"
B_OUT = "main.inspire.b_out"
A_VARIANCE_VIEW = "`main`.`inspire`.`main_inspire_a_out__variance__a1__implement_scope`"
SOURCE = "main.s.orders"
COLUMNS = {A_OUT: ["record_key", "value"], B_OUT: ["record_key", "value"], SOURCE: ["order_id"],
           "main.inspire.main_inspire_a_out__variance__a1__implement_scope": ["unit"]}

PAGE_A = {"id": "a", "use_case_id": "UC-A", "result_table": A_OUT, "datasets": [
    {"name": "records", "sql": f"SELECT o.* FROM {A_OUT} AS o JOIN {A_VARIANCE_VIEW} AS v ON v.unit = o.record_key"}]}
PAGE_B = {"id": "b", "use_case_id": "UC-B", "result_table": B_OUT, "datasets": [
    {"name": "records", "sql": f"SELECT o.* FROM {B_OUT} AS o JOIN {SOURCE} AS s ON s.order_id = o.record_key"}]}


def _publish_b_into_the_app_of_a(agent_ns):
    pages = [copy.deepcopy(PAGE_A), copy.deepcopy(PAGE_B)]
    skip = (B_OUT, None, None, None)
    scopes = agent_ns["implement_app_read_scopes_for_pages"](pages, {}, skip, lambda t: COLUMNS.get(t, []), DB, "UC-B")
    for entry in scopes.values():
        entry["ready"] = True
    return agent_ns["scope_app_pages"](pages, pages[1], scopes), scopes


def test_a_shared_app_publish_leaves_the_sibling_pages_reads_as_its_own_build_wrote_them(agent_ns):
    rewritten, scopes = _publish_b_into_the_app_of_a(agent_ns)
    assert rewritten[0]["datasets"] == PAGE_A["datasets"], rewritten[0]["datasets"]
    assert shell_sql.reads_table(rewritten[0]["datasets"][0]["sql"], A_OUT), "the compare KPI needs the result table read as is"
    assert not any("uc_b" in e["view"] for e in scopes.values() if "a_out" in e["view"]), "no view of the sibling's tables carries this tag"


def test_the_publishing_use_cases_own_new_source_still_gets_its_view_and_nothing_stays_raw(agent_ns):
    rewritten, scopes = _publish_b_into_the_app_of_a(agent_ns)
    assert [e["table"] for e in scopes.values()] == [SOURCE], scopes
    assert SOURCE not in rewritten[1]["datasets"][0]["sql"]
    assert agent_ns["implement_app_raw_reads"](rewritten, scopes, (B_OUT,)) == []


C_OUT = "main.inspire.c_out"
A_SQL = f"SELECT o.* FROM {A_OUT} AS o JOIN {SOURCE} AS s ON s.order_id = o.record_key"
COLUMNS[C_OUT] = ["record_key", "value"]


def _page(uc, out, sql):
    return {"id": uc.lower(), "use_case_id": uc, "result_table": out, "datasets": [{"name": "records", "sql": sql}]}


def _publish(agent_ns, held, page, out):
    # What one publish does to the App: the new page replaces its own entry (or joins), then every page is scoped for this tag.
    pages = [p for p in held if p["id"] != page["id"]] + [copy.deepcopy(page)]
    scopes = agent_ns["implement_app_read_scopes_for_pages"](pages, {}, (out,), lambda t: COLUMNS.get(t, []), DB, page["use_case_id"])
    for entry in scopes.values():
        entry["ready"] = True
    done = agent_ns["scope_app_pages"](pages, pages[-1], scopes)
    assert agent_ns["implement_app_raw_reads"](done, scopes, (out,)) == []
    return done


def _own(pages, uc):
    return next(p for p in pages if p["use_case_id"] == uc)["datasets"]


def test_three_use_cases_published_into_one_app_each_keep_their_own_reads_and_a_rebuild_of_the_first_changes_nothing(agent_ns):
    a, b, c = (_page("UC-A", A_OUT, A_SQL), _page("UC-B", B_OUT, PAGE_B["datasets"][0]["sql"]),
               _page("UC-C", C_OUT, f"SELECT o.* FROM {C_OUT} AS o JOIN {SOURCE} AS s ON s.order_id = o.record_key"))
    app = _publish(agent_ns, [], a, A_OUT)
    first = copy.deepcopy(_own(app, "UC-A"))
    assert "uc_a__implement_scope" in first[0]["sql"] and shell_sql.reads_table(first[0]["sql"], A_OUT)
    app = _publish(agent_ns, app, b, B_OUT)
    assert _own(app, "UC-A") == first
    app = _publish(agent_ns, app, c, C_OUT)
    for uc, out, own in (("UC-A", A_OUT, "uc_a"), ("UC-B", B_OUT, "uc_b"), ("UC-C", C_OUT, "uc_c")):
        sql = _own(app, uc)[0]["sql"]
        assert shell_sql.reads_table(sql, out), (uc, sql)
        assert own + "__implement_scope" in sql and sql.count("__implement_scope") == 1, (uc, sql)
    assert _own(app, "UC-A") == first
    again = _publish(agent_ns, app, a, A_OUT)
    assert _own(again, "UC-A") == first, "a rebuild of A alone, after B and C joined, writes A's reads exactly as the first time"
    assert _own(again, "UC-B") == _own(app, "UC-B") and _own(again, "UC-C") == _own(app, "UC-C")


# REQ-1233 (walk1233d): the result table's own companions (__segments, __assign, __migration) are the use case's outputs, granted and read
# as is like the result table. They are not sources: a user-authorization App gave them App-owned views, the dataset read of the
# segment cards was rewritten to the view, and the App check refused "table cards in segment_cards reads <result>__segments" every round.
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
