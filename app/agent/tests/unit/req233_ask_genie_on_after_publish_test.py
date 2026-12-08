"""REQ-233 (FW4): after a publish the MVP must not show "Ask Genie is off ... v2 Genie Agent no longer passes its checks".

A saved Genie Agent built with a Table Scope holds the scope view. The publish replays it through the build's own check; when that
passes, the App record carries the space id (genie set, no genie_note), so the App page shows Ask Genie on."""
import json

from rc14_space_sql_scope_test import TABLE, _scopes
from rc2_fix_genie_grouping_test import _built_space
from v141_app_shell_test import shell_core


def _app_record(agent_ns, allowed_tables, scopes):
    saved = _built_space(agent_ns, scopes)
    allowed = agent_ns["implement_genie_allowed"](allowed_tables, scopes)
    errors = agent_ns["normalize_genie_space"](json.dumps(saved), allowed)[3]
    story = object.__new__(agent_ns["DatabricksInspire"])
    outputs = {"genie_space": True, "app_access": "sp"}
    context = {"uc_id": "N01-U02", "use_case": {"Name": "Orders"}, "spec": {"outputs": outputs},
               "assets": {"genie_space": "01f0aa11bb22cc33"} if not errors else {},
               "asset_status": {"genie_space": {"message": errors[0]} if errors else {}}}
    genie, note = story._implement_app_genie(context)
    settings = agent_ns["implement_app_settings"](1, "Orders", ["n01_u02"], genie, note, "2026-12-07T00:00:00Z", outputs)
    return errors, settings


def test_a_published_scoped_genie_agent_leaves_ask_genie_on_in_the_app_record(agent_ns):
    errors, settings = _app_record(agent_ns, [TABLE], _scopes(agent_ns))
    assert errors == [], errors
    assert settings["genie"]["space_id"] == "01f0aa11bb22cc33" and settings["genie_note"] == ""
    assert shell_core.genie_problems(settings, "the App's") == []
    assert "no longer passes its checks" not in json.dumps(settings)
