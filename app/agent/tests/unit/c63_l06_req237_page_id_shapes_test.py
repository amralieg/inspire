"""REQ-237 (c63 lane 06 re-verify): the failed-build status line never names an App page id, in each wording a step can raise it.

w68_req237_failed_page_id_test pins two wordings; these pin the others a step writes ("on page n06_u01", a list of pages, a quoted id)."""
import pytest

PAGE_ID_WORDINGS = [
    "page n06_u01: chart limits_used failed",
    "on page n06_u01 the table has no rows",
    "page n06_u01 and page n06_u02 could not be drawn",
    "App files do not hold together: page n06_u02: table cards in segment_cards reads a table",
]


@pytest.mark.parametrize("raw", PAGE_ID_WORDINGS)
def test_status_error_never_names_a_page_id(agent_ns, raw):
    text = agent_ns["implement_status_error"](raw)
    assert "n06_u0" not in text, text


def test_status_error_keeps_a_page_that_has_a_plain_name(agent_ns):
    text = agent_ns["implement_status_error"]("the page Loss desk has no chart")
    assert "Loss desk" in text, text
