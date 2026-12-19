"""REQ-404: a page of another use case on a shared App that no longer works at the default filters does not stop this use case's
publish. The other page is kept as it was and named in a warning. A problem with this use case's own page, or with the App as a whole,
still refuses the build."""
import os  # noqa: E402
import sys  # noqa: E402

SERVER = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402


def split_check(problems, pages, own_id):
    """The one attribution (shell_core.page_problems_split), read as (own problems, the pages kept)."""
    own, kept = shell_core.page_problems_split(problems, pages, own_id)
    return own, [p for p, _problems in kept]


OWN = {"id": "n01_u01_s5150", "title": "Churn desk", "use_case_id": "N01-U01"}
OTHER = {"id": "n01_u07", "title": "Sales desk", "use_case_id": "N01-U07"}
OTHER_LONG = {"id": "n01_u07_s5150", "title": "Stock desk", "use_case_id": "N01-U09"}
OWN_FAIL = "page n01_u01_s5150: kpi:revenue failed: DIVIDE_BY_ZERO"
OTHER_FAIL = "page n01_u07: chart:by_category failed: TABLE_OR_VIEW_NOT_FOUND"
APP_FAIL = "the App files do not hold together: the warehouse is not set"


def test_another_use_cases_failing_page_is_kept_and_does_not_belong_to_this_build(agent_ns):
    own, kept = split_check([OWN_FAIL, OTHER_FAIL, APP_FAIL], [OWN, OTHER], OWN["id"])
    assert own == [OWN_FAIL, APP_FAIL], "this use case's page and the App as a whole still refuse the build"
    assert [p["id"] for p in kept] == ["n01_u07"], "only the other use case's page is kept"


def test_a_page_id_that_prefixes_another_page_id_is_not_mixed_up(agent_ns):
    problem = "page n01_u07_s5150: kpi:stock failed: DIVIDE_BY_ZERO"
    own, kept = split_check([problem], [OWN, OTHER, OTHER_LONG], OWN["id"])
    assert own == [] and [p["id"] for p in kept] == ["n01_u07_s5150"], "'page n01_u07:' must not match 'page n01_u07_s5150:'"
    own, kept = split_check(["page n01_u07: chart:x failed: E"], [OWN, OTHER, OTHER_LONG], OWN["id"])
    assert own == [] and [p["id"] for p in kept] == ["n01_u07"]


def test_a_problem_that_names_this_page_and_another_stays_with_this_build(agent_ns):
    both = "page n01_u01_s5150: the join reads page n01_u07: E"
    own, kept = split_check([both], [OWN, OTHER], OWN["id"])
    assert own == [both] and kept == [], "a problem that touches this page is never waved through"


def test_the_kept_page_warning_names_the_use_case_to_rebuild_and_says_the_page_stays(agent_ns):
    warn = lambda pages: agent_ns["implement_app_kept_warning"](pages, "App")
    [text] = warn([OTHER])
    assert text == ("App: page 'Sales desk' of use case N01-U07 no longer works at the default filters, so the App keeps it as it was. "
                    "To fix it: build that use case again with Add or change features on the Build page or remove the page"), text
    assert warn([]) == []
    [two] = warn([OTHER, OTHER_LONG, OTHER])
    assert two.startswith("App: pages 'Sales desk' of use case N01-U07 and 'Stock desk' of use case N01-U09 no longer work at the "
                          "default filters, so the App keeps them as they were."), two
    assert two.count("'Sales desk'") == 1, "a page named twice is listed once"


def test_this_builds_own_page_failing_still_refuses_with_the_default_filters_reason(agent_ns):
    error = agent_ns["implement_app_check_failure"]([OWN_FAIL], "App")
    assert type(error) is RuntimeError
    assert str(error) == "the App was run at its default filters and " + agent_ns["inspire_listing"]([OWN_FAIL])


# --- REQ-E2E-01: a read that fails for another use case's page is that page's problem, not the build's ---

def test_a_read_error_of_another_use_cases_page_names_that_page_and_is_kept(agent_ns, tmp_path):
    """Fails before the fix: the served-rows read of the other page raised unnamed, so the build took the warehouse error (no read
    access on the other page's table) as its own and stopped after every Genie round."""
    import copy
    import json
    import shell_db
    from v141_app_shell_test import PAGE, SETTINGS, ShapedWorkspace, app_dir
    own = copy.deepcopy(PAGE)
    other = json.loads(json.dumps(PAGE).replace("main.pricing.", "main.other_use_case."))
    other["id"] = "n09_u01"
    denied = "[INSUFFICIENT_PERMISSIONS] Insufficient privileges: no SELECT on Table 'main.other_use_case.loss_desk_out'"
    ws = ShapedWorkspace(lambda sql: shell_db.QueryError(denied) if "main.other_use_case." in sql else None)
    root = app_dir(tmp_path, settings=dict(SETTINGS, pages=[own["id"], other["id"]]), pages=[own, other])
    shell = shell_core.Shell(root, env={"DATABRICKS_WAREHOUSE_ID": "wh1"}, sp_factory=lambda: ws, user_factory=lambda h, t: ws)
    metas, served, failed = agent_ns["implement_served_pages"](shell, {}, shell_core.served_filter_problem,
                                                                 (shell_core.HttpError, shell_db.QueryError))
    assert list(served) == [own["id"]] and own["id"] in metas and other["id"] not in metas
    assert failed and all(p.startswith(f"page {other['id']}:") and "INSUFFICIENT_PERMISSIONS" in p for p in failed)
    mine, kept = split_check(failed, [own, other], own["id"])
    assert mine == [] and [p["id"] for p in kept] == [other["id"]]


def test_a_read_error_of_a_page_reaches_the_failed_list_only_through_the_one_redaction(agent_ns, tmp_path):
    """Fails before the fix: the page's read error went into the failed list as raw text, so a value the warehouse quoted in it reached the build."""
    import json
    import shell_db
    from v141_app_shell_test import PAGE, SETTINGS, ShapedWorkspace, app_dir
    cast = "[CAST_INVALID_INPUT] The value 'ZQV9101QZ' of the type \"STRING\" cannot be cast to \"INT\" because it is malformed. SQLSTATE: 22018"
    ws = ShapedWorkspace(lambda sql: shell_db.QueryError(cast))
    root = app_dir(tmp_path, settings=dict(SETTINGS, pages=[PAGE["id"]]), pages=[json.loads(json.dumps(PAGE))])
    shell = shell_core.Shell(root, env={"DATABRICKS_WAREHOUSE_ID": "wh1"}, sp_factory=lambda: ws, user_factory=lambda h, t: ws)
    _, _, failed = agent_ns["implement_served_pages"](shell, {}, shell_core.served_filter_problem, (shell_core.HttpError, shell_db.QueryError))
    assert failed and all("CAST_INVALID_INPUT" in p and "ZQV9101QZ" not in p for p in failed)


def test_the_check_of_the_app_names_the_page_whose_read_was_denied_and_still_checks_the_others(agent_ns, tmp_path):
    """Fails before the fix: Shell.checked let the warehouse error of another use case's page escape unnamed, so the build took it as a
    problem of the App as a whole and stopped after every Genie round (hb00r5: no SELECT on another walk's assumptions table)."""
    import copy
    import json
    import shell_db
    from v141_app_shell_test import PAGE, SETTINGS, ShapedWorkspace, app_dir
    own = copy.deepcopy(PAGE)
    other = json.loads(json.dumps(PAGE).replace("main.pricing.", "main.other_use_case."))
    other["id"] = "n09_u01"
    denied = "[INSUFFICIENT_PERMISSIONS] Insufficient privileges: no SELECT on Table 'main.other_use_case.loss_desk_out_assumptions'"
    # the read of the decision list's columns (Shell.list_columns) is the one the page check ran unguarded
    ws = ShapedWorkspace(lambda sql: None)
    root = app_dir(tmp_path, settings=dict(SETTINGS, pages=[other["id"], own["id"]]), pages=[own, other])
    shell = shell_core.Shell(root, env={"DATABRICKS_WAREHOUSE_ID": "wh1"}, sp_factory=lambda: ws, user_factory=lambda h, t: ws)
    read_records = shell.check_records

    def check_records(headers, page, *rest):
        # the reads of one page that the page check ran unguarded (list_columns of the decision list, the records read after an empty first
        # one) raise like this
        if page["id"] == other["id"]:
            raise shell_db.QueryError(denied)
        return read_records(headers, page, *rest)
    shell.check_records = check_records
    found = shell.checked({})
    failed = [text for kind, text in found if kind == shell_core.CHECK_FAILED]
    assert failed and all(text.startswith(f"page {other['id']}:") and "INSUFFICIENT_PERMISSIONS" in text for text in failed), failed
    mine, kept = split_check(failed, [own, other], own["id"])
    assert mine == [] and [p["id"] for p in kept] == [other["id"]]
    assert not any(own["id"] in text.split(":")[0] and "INSUFFICIENT" in text for _k, text in found), "the own page was still checked and is clean"
