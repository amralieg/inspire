"""c52 b98 (INS-AMR-21): regression tests, named by ledger id, for bugs the coverage map listed with no test naming them."""
from v149_app_alerts_test import alerts_shell, save
from v232_text_limit_fit_test import LONG_QUESTION, _forecast, _length_problems, shell_sql


def test_req_133_a_page_question_over_240_characters_never_blocks_the_publish():
    """REQ-133: 'page.json does not fit the App: the page question is longer than 240 characters' stopped the MVP publish."""
    page = _forecast()
    page["question"] = LONG_QUESTION
    assert any("question is longer than 240 characters" in p for p in shell_sql.spec_problems(page))
    shell_sql.fit_text_limits(page)
    assert len(page["question"]) <= 240 and _length_problems(page) == []


def test_req_c47_cuj_c_f15_an_alert_with_no_recipient_is_saved_in_app_only_and_subscribes_no_one(tmp_path):
    """REQ-C47-CUJ-C-F15 (D-AMR-07): an alert saved with no recipient has no subscribers and emails no one."""
    s, ws = alerts_shell(tmp_path)
    status, out = save(s, emails=[])
    assert status == 200, out
    body = ws.posted()[0]
    assert body["evaluation"]["notification"]["subscriptions"] == []
