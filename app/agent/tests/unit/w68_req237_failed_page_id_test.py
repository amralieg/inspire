"""REQ-237: a failed build's status line never names an internal page id ("page n06_u01"), whatever step raised it."""


def test_a_failed_app_fit_error_never_shows_a_page_id(agent_ns):
    for raw in ("App files do not hold together: page n06_u02: table cards in segment_cards reads a table",
                "page n06_u01: the chart has no data"):
        text = agent_ns["implement_status_error"](raw)
        assert "n06_u0" not in text, text


def test_ordinary_words_after_page_are_kept(agent_ns):
    text = agent_ns["implement_status_error"]("the landing page is missing a title")
    assert "landing page is missing a title" in text, text


def test_every_spelling_of_a_page_id_is_hidden_and_ordinary_page_words_stay(agent_ns):
    # REQ-237 (class sweep): plural lists, quotes, a capital P, "page_id" and a colon never carry the id into the status line.
    for raw in ("pages n06_u01 and n06_u02 do not hold together", "page 'n06_u01' has no data", 'App page "n06_u01" failed',
                "page_id n06_u01 failed", "page: n06_u01 failed", "Page n06_u01: chart failed", "page N06_U01: x",
                "page n06_u01-extra failed", "pages n06_u01, n06_u02 and n06_u03 failed"):
        text = agent_ns["implement_status_error"](raw)
        assert "n06_u0" not in text.lower(), (raw, text)
    for kept in ("the landing page is missing a title", "page 3 of the report is empty", "the pages are slow to load"):
        assert agent_ns["implement_status_error"](kept).startswith(kept.split(" is ")[0].split(" are ")[0].split(" of ")[0]), kept


def test_a_failed_app_build_names_the_page_by_its_use_case(agent_ns):
    """REQ-1242. Fail-pre: the error said "a page", so the person could not tell which page failed."""
    raw = "the App files do not hold together: page ai009uc004: table cards in segment_cards reads cat._s.t__segments; point its dataset at that table"
    text = agent_ns["implement_status_error"](raw, "Regions to decide")
    assert 'the "Regions to decide" page' in text, text
    assert "ai009uc004" not in text and "cat._s" not in text, text
    assert "a page" in agent_ns["implement_status_error"](raw) and "ai009uc004" not in agent_ns["implement_status_error"](raw), "without a use case name the id still never shows"
    assert "a page" in agent_ns["implement_status_error"](raw, "  "), "a blank name is no name"


def test_a_failed_app_build_status_names_the_use_case_page_end_to_end(agent_ns):
    """REQ-1242. Fail-pre: the build error on the failed output said "a page" because the caller never passed the use case name."""
    from v140_implement_test import VALID, _NB_SPEC, _inspire, _left_by
    from v120_artifacts_support import FakeSpark
    inst = _inspire(agent_ns, FakeSpark())
    previous = dict(VALID, outputs={**VALID["outputs"], "app": True, "app_name": "churn-desk"})
    inst._implement_previous = lambda t: {"spec_version": 2, "spec_json": previous}
    inst._implement_carried = lambda t: ({"notebook_path": "/W/nb", "job_id": 77, "last_preview_run_id": 5, "result_rows": 40,
                                          "dashboard_id": "d1", "genie_space_id": "g1", "app_name": "churn-desk"}, _left_by(2))
    inst.updates = []
    inst._implement_update = lambda key, **f: inst.updates.append(f)
    inst._implement_use_case_row = lambda sid, uc: {"No": "N01-U01", "Name": "Predict churn", "genie_instruction": "Build"}
    inst._row_to_uc = lambda row: dict(row)
    inst._genie_notebook_spec = lambda uc: dict(_NB_SPEC)
    inst._genie_widget_names = lambda instruction, spec: ["result_table"]
    inst._genie_involved_tables = lambda uc: ["main.s.orders"]
    inst._implement_runner = lambda uc: "runner"
    inst._implement_fill_and_preview = inst._implement_schedule = inst._implement_dashboard = inst._implement_genie_space = inst._implement_alert = lambda *a: None

    def broken_app(context, runner):
        raise RuntimeError("the App files do not hold together: page ai009uc004: table cards in segment_cards reads cat._s.t__segments")

    inst._implement_app = broken_app
    inst._implement_share = lambda uc, table, spec, assets, job_id, asset_status=None, sources=(), requester=None: []
    inst._implement_one_locked({"session_id": 5150, "use_case_id": "N01-U01", "spec_version": 3,
                                "spec_json": dict(previous, retry_outputs=["app"])}, (5150, "N01-U01", 3))
    final = inst.updates[-1]
    error = final["asset_status"]["app"]["error"]
    assert final["asset_status"]["app"]["state"] == "failed"
    assert 'the "Predict churn" page' in error and "ai009uc004" not in error, error
    assert 'the "Predict churn" page' in final["status_message"], final["status_message"]
