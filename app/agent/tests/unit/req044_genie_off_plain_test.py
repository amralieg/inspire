# REQ-044: the Ask Genie-off sentence the App shows never carries a UUID or a file path (the browser half is web/test/genieOffText.test.mjs).
import pytest

from v141_app_shell_test import SETTINGS, call, shell
from v200_kinds_ask_genie_test import element_body
import shell_core

LEAK = ("The Genie Agent did not build: space 01ef2a3b-4c5d-6e7f-8a9b-0c1d2e3f4a5b failed in "
        "/opt/venv/lib/python3.11/site-packages/x.py and C:\\Users\\a\\env\\python.exe")


def test_plain_note_drops_uuids_and_paths_and_keeps_the_sentence():
    out = shell_core.plain_note(LEAK)
    assert "01ef2a3b" not in out and "/opt" not in out and "site-packages" not in out and "C:\\" not in out
    assert out.startswith("The Genie Agent did not build: space")
    assert shell_core.plain_note("The warehouse was stopped.") == "The warehouse was stopped."
    assert shell_core.plain_note(None) == ""


@pytest.mark.parametrize("holder", ["app", "page"])
def test_page_genie_returns_the_plain_note_for_an_off_genie(holder):
    page = {"id": "p1"}
    settings = dict(SETTINGS, genie=None, genie_note=LEAK)
    if holder == "page":
        page.update(genie=None, genie_note=LEAK)
        settings = dict(SETTINGS)
    genie, note = shell_core.page_genie(settings, [page], page)
    assert not genie and "01ef2a3b" not in note and "/opt" not in note and note.startswith("The Genie Agent did not build")


def test_the_refusal_a_person_reads_carries_no_uuid_or_path(tmp_path):
    s, sp_ws, _user, _made = shell(tmp_path, dict(SETTINGS, genie=None, genie_note=LEAK))
    status, out = call(s, "POST", "genie/explain", body=element_body(question="Why?"))
    assert status == 409 and "did not build" in out["error"]
    assert "01ef2a3b" not in out["error"] and "/opt" not in out["error"] and sp_ws.genie == []
