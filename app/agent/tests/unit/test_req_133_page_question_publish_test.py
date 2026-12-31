"""REQ-133: an MVP build ended SUCCESS but the App was NOT published ("page.json does not fit the App: the page question is longer
than 240 characters", after 3 Genie rounds). The fix (v2.3.2 fit_text_limits) is on dev; this file pins the row's own scenario:
a page whose question is far over the limit passes the publish validator once the last round has cut it, and keeps its closing "?"."""
import pytest

from v232_text_limit_fit_test import LONG_QUESTION, _forecast, _length_problems, shell_sql


@pytest.mark.parametrize("length", [241, 300, 2000])
def test_req_133_a_page_question_over_240_characters_is_fitted_and_the_app_fits(length):
    page = _forecast()
    page["question"] = (LONG_QUESTION * 10)[:length]
    assert any("question is longer than 240 characters" in p for p in shell_sql.spec_problems(page))
    shell_sql.fit_text_limits(page)
    assert len(page["question"]) <= 240
    assert _length_problems(page) == []
    assert not any("longer than" in p for p in shell_sql.spec_problems(page))
