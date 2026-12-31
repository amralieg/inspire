"""REQ-1228: GET /api/app answers 200 for every shape of generated App the walk met, never HTTP 500. The shapes: a page the loader set
aside next to a good one, an App with no Genie space, and an App whose settings list no pages. A page that fails to load is shown
set aside; it never takes the whole App down."""
import copy
import os
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from v141_app_shell_test import PAGE, SETTINGS, app_dir, call, shell  # noqa: E402
import shell_core  # noqa: E402


def _info(tmp_path, settings=None, pages=None):
    s, *_rest = shell(tmp_path, settings, pages)
    return call(s, "GET", "app", headers={"x-forwarded-email": "a@example.com"})


def test_a_good_app_answers_200(tmp_path):
    status, info = _info(tmp_path)
    assert status == 200 and [p["id"] for p in info["pages"]] == ["n01_u05"]


def test_a_page_set_aside_does_not_turn_the_app_into_a_500(tmp_path):
    broken = copy.deepcopy(PAGE)
    broken["id"] = "broken_page"
    broken["charts"][0]["dataset"] = "nowhere"
    settings = dict(SETTINGS, pages=["n01_u05", "broken_page"])
    status, info = _info(tmp_path, settings, [PAGE, broken])
    assert status == 200, info
    assert {"n01_u05", "broken_page"} <= {p["id"] for p in info["pages"]}


def test_an_app_with_no_genie_space_answers_200(tmp_path):
    settings = dict(SETTINGS, genie=None, genie_note="The Genie Agent failed to build")
    status, info = _info(tmp_path, settings)
    assert status == 200 and info["genie"]["enabled"] is False


@pytest.mark.parametrize("drop", ["subtitle", "built_at"])
def test_an_app_missing_an_optional_setting_answers_200(tmp_path, drop):
    settings = {k: v for k, v in SETTINGS.items() if k != drop}
    status, _info_ = _info(tmp_path, settings)
    assert status == 200


def test_an_app_without_requests_or_the_sdk_answers_200_with_its_own_workspace_clients(tmp_path, monkeypatch):
    for name in ("requests", "databricks", "databricks.sdk", "databricks.sdk.core"):
        monkeypatch.setitem(sys.modules, name, None)
    monkeypatch.setenv("DATABRICKS_HOST", "dbc-1.example.com")
    assert shell_core.sp_workspace_factory().host
    s = shell_core.Shell(app_dir(tmp_path), env={"DATABRICKS_WAREHOUSE_ID": "wh1", "DATABRICKS_HOST": "dbc-1.example.com"})
    status, info = call(s, "GET", "app", headers={"x-forwarded-email": "a@example.com"})
    assert status == 200 and [p["id"] for p in info["pages"]] == ["n01_u05"], info
