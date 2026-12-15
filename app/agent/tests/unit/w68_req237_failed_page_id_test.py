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


def test_a_failed_app_build_names_the_page_and_keeps_its_reason(agent_ns):
    """C82-MVP-GENIEFIT. Fail-pre: the error stopped at "no page is left to show", so the person could not tell which page or why."""
    raw = ("the App still failed after 3 Genie rounds: the App was run at its default filters and the App files do not hold together: "
           "no page is left to show; page ai009uc004: table cards in segment_cards reads cat._s.t__segments; point its dataset at that table")
    text = agent_ns["implement_status_error"](raw, "Regions to decide")
    assert 'the "Regions to decide" page' in text and "table cards in segment_cards reads a table" in text, text
    assert "ai009uc004" not in text and "cat._s" not in text, text
    assert "a page: table cards" in agent_ns["implement_status_error"](raw), "without a use case name the page is still not shown by its id"
