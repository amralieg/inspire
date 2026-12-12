"""REQ-233: after publish the App page shows Ask Genie as on when the page has a Genie Agent space, with no "Ask Genie is off" text."""
import shell_core
from v211_genie_agent_test import agent_shell


def test_req233_a_published_page_with_a_genie_space_is_on_and_carries_no_off_note(tmp_path):
    s, _ws, _made = agent_shell(tmp_path)
    page = s.pages[0]
    info = s.genie_info(page, "https://dbc-1.example.com")
    assert info["enabled"] is True and info["note"] == ""
    assert info["url"].endswith("/genie/rooms/01f0aa11bb22cc33")


def test_req233_a_page_whose_genie_agent_was_not_kept_says_why_it_is_off_in_plain_words():
    note = "The v2 Genie Agent no longer passes its checks (ref 0123abcd-0123-0123-0123-0123456789ab at /Workspace/x/y)."
    genie, shown = shell_core.page_genie({}, [{"id": "p"}], {"id": "p", "genie": None, "genie_note": note})
    assert genie is None and shown.startswith("The v2 Genie Agent no longer passes its checks")
    assert "0123abcd" not in shown and "/Workspace" not in shown, "the off reason carries no id or path"


def test_req044_the_off_note_drops_a_traceback_and_an_undashed_id():
    note = "Genie is off.\nTraceback (most recent call last):\n  File \"/opt/env/bin/app.py\", line 1\nValueError: space 0123abcd012301230123012301234567"
    assert shell_core.plain_note(note) == "Genie is off."
    assert shell_core.plain_note("space 0123ABCD012301230123012301234567 is gone") == "space is gone"
