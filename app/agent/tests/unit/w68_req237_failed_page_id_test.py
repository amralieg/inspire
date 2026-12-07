"""REQ-237: a failed build's status line never names an internal page id ("page n06_u01"), whatever step raised it."""


def test_a_failed_app_fit_error_never_shows_a_page_id(agent_ns):
    for raw in ("App files do not hold together: page n06_u02: table cards in segment_cards reads a table",
                "page n06_u01: the chart has no data"):
        text = agent_ns["implement_status_error"](raw)
        assert "n06_u0" not in text, text


def test_ordinary_words_after_page_are_kept(agent_ns):
    text = agent_ns["implement_status_error"]("the landing page is missing a title")
    assert "landing page is missing a title" in text, text
