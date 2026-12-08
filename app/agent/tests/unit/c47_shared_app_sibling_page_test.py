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
