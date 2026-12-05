"""FX-56 (REQ-465): the Excel ID cell links to the use case in the Inspire App; the notebook link moves to a Notebook column.
Without the App URL (a run started outside the App) the ID keeps linking the notebook, as before."""
import io
import types
from urllib.parse import quote

import openpyxl
import pytest

from v120_artifacts_support import make_inspire
from v120_genie_support import make_uc

APP = "https://inspire-1234.example.databricksapps.com"
NOTEBOOK = "https://h.example/editor/notebooks/7"


@pytest.fixture
def ranked(agent_ns, monkeypatch):
    monkeypatch.setattr(agent_ns["workspace"], "ImportFormat", types.SimpleNamespace(AUTO="AUTO"), raising=False)
    monkeypatch.setattr(agent_ns["DatabricksInspire"], "_get_use_case_notebook_url",
                        lambda self, uc: NOTEBOOK if uc["No"] != "N01-U02" else "")
    return agent_ns


def link(cell):
    """The address Excel opens: the stored target plus its #location (openpyxl keeps the fragment apart)."""
    h = cell.hyperlink
    return None if h is None else h.target + ("#" + h.location if h.location else "")


def sheet_of(ns, app_url, ids=("N01-U01", "N01-U02")):
    attrs = {} if app_url is None else {"inspire_app_url": app_url}
    obj = make_inspire(ns, **attrs)
    obj._generate_use_case_excel("English", "en", {"Sales": [make_uc(i) for i in ids]})
    book = openpyxl.load_workbook(io.BytesIO(next(iter(obj.w_client.workspace.files.values()))))
    return book["Use Cases"]


def test_the_id_cell_links_the_use_case_in_the_app_and_the_notebook_has_its_own_column(ranked):
    sheet = sheet_of(ranked, APP)
    headers = [c.value for c in sheet[1]]
    assert headers[0] == "ID" and headers[1] == "Notebook", headers
    assert link(sheet["A2"]) == f"{APP}/#/review/4242/N01-U01"
    assert sheet["B2"].value == "Open the Genie notebook" and link(sheet["B2"]) == NOTEBOOK
    assert sheet["B3"].value in (None, "") and sheet["B3"].hyperlink is None, "no notebook, no link"
    assert link(sheet["A3"]) == f"{APP}/#/review/4242/N01-U02"


def test_ids_with_spaces_or_slashes_are_url_encoded(ranked):
    uid = "N01 U/01"
    sheet = sheet_of(ranked, APP + "/", ids=(uid,))
    assert link(sheet["A2"]) == f"{APP}/#/review/4242/{quote(uid, safe='')}"
    assert "%20" in link(sheet["A2"]) and "%2F" in link(sheet["A2"])


def test_without_the_app_url_the_id_links_the_notebook_as_before(ranked):
    sheet = sheet_of(ranked, None)
    assert link(sheet["A2"]) == NOTEBOOK
    assert sheet["A3"].hyperlink is None
    headers = [c.value for c in sheet[1]]
    assert "Notebook" not in headers
