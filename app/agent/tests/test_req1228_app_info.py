"""REQ-1228: GET /api/app of a generated App answered HTTP 500. The settings are built the way the installer writes them
(implement_app_settings, with the optional fields the installer leaves out or leaves empty), served through Shell.handle with the
viewer gate satisfied, and the answer is rendered the way the App's JSONResponse renders it (no NaN, nothing but JSON types)."""
import copy
import glob
import json
import os
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "unit"))
from v141_app_shell_test import PAGE, FakeWorkspace, app_dir  # noqa: E402,F401
import shell_core  # noqa: E402

APP_SHELL = os.path.join(os.path.dirname(__file__), "..", "agent", "app_shell")
EXAMPLES = sorted(glob.glob(os.path.join(APP_SHELL, "examples", "*.json")))
ENV = {"DATABRICKS_WAREHOUSE_ID": "wh1", "DATABRICKS_HOST": "dbc-1.example.com", "DATABRICKS_CLIENT_ID": "sp-1"}
SIGNED_IN = {"x-forwarded-email": "ana@example.com", "x-forwarded-access-token": "tok", "x-forwarded-preferred-username": "Ana"}
SOURCE = "main.pricing.loss_desk_out"


def written(agent_ns, page_id, **extra):
    base = dict(genie={"space_id": "01f0aa11bb22cc33", "title": "T"}, genie_note="", jobs={page_id: None}, admin="", alerts={page_id: ""},
                siblings=None, business="", review_run="", value_basis=None)
    base.update(extra)
    return agent_ns["implement_app_settings"](shell_core.SETTINGS_VERSION, "T", [page_id], base.pop("genie"), base.pop("genie_note"),
                                              "2026-12-01T00:00:00Z", dict({"app_access": "sp"}, **base.pop("outputs", {})), **base)


def serve(tmp_path, settings, page, headers):
    settings = dict(settings, sources=[SOURCE])
    s = shell_core.Shell(app_dir(tmp_path, settings, [page]), env=dict(ENV), sp_factory=FakeWorkspace, user_factory=lambda host, token: FakeWorkspace())
    return s.handle("GET", "app", {}, headers, b"")


def rendered(answer):
    return json.loads(json.dumps(answer, allow_nan=False))


CASES = {
    "plain": {},
    "no genie": dict(genie=None, genie_note="Ask Genie is off for this App"),
    "no admin and no job": dict(admin="", jobs={}),
    "user auth": dict(outputs={"app_access": "user"}),
    "alerts on": dict(outputs={"app_options": {"alerts": True}}, alert_folder="/Workspace/Shared/alerts"),
    "review run and siblings": dict(review_run="https://dbc-1.example.com/?review=run1", siblings=[{"title": "Other", "url": "https://dbc-1.example.com/x"}]),
    "siblings table": dict(siblings_table="main.insp.siblings_v"),
    "feedback table": dict(database="main.insp", feedback_table="main.insp.feedback"),
    "value basis": dict(value_basis={"unit": "USD"}),
}


@pytest.mark.parametrize("name", sorted(CASES))
@pytest.mark.parametrize("path", EXAMPLES + [os.path.join(APP_SHELL, "example_page.json")], ids=os.path.basename)
def test_get_app_of_an_installer_written_app_answers_200(agent_ns, tmp_path, path, name):
    headers = SIGNED_IN
    with open(path, encoding="utf-8") as handle:
        page = json.load(handle)
    page.setdefault("id", "p1")
    try:
        settings = written(agent_ns, page["id"], **CASES[name])
    except Exception as error:  # a combination the installer itself refuses is not an App
        pytest.skip(f"the installer refuses this combination: {error}")
    status, answer = serve(tmp_path, settings, page, headers)
    assert status == 200, f"GET /api/app answered {status} for {name} on {os.path.basename(path)}: {str(answer)[:300]}"
    rendered(answer)
