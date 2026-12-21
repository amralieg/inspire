"""REQ-012: the top filters show the same grouping as the Work filters, and the grouping picked in the wizard.

Real path: the wizard's Data groups setting -> the notebook's implement_app_page -> the App shell's list_column_filters (the top bar and the
Work list's column filters) and, at run time, the saved setting -> Shell.live_grouping. ALREADY-ON-DEV: the row-named proof of that path."""
import copy
import os
import sys
import types

import pytest

from v161_app_column_filters_test import returns_page

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql  # noqa: E402


def wizard_setting(value):
    return [{"name": "group_by", "source": "widget", "kind": "choice", "many": True, "group": "scope", "default": value,
             "choices": ["channel", "return_reason"], "solo": ["all"]}]


@pytest.mark.parametrize("picked", ["channel", "channel, return_reason", "return_reason, channel"])
def test_req012_the_top_filters_are_exactly_the_wizard_grouping_with_the_work_list_labels(agent_ns, picked):
    page = agent_ns["implement_app_page"](returns_page(), "N09-U03", {}, "main.shop.returns_out", wizard_setting(picked), shell_sql=shell_sql)
    wanted = [name.strip() for name in picked.split(",")]
    shown = shell_sql.list_shown(page["records"])
    top = [f for f in shell_sql.list_column_filters(page) if f.get("grouping")]
    assert sorted(f["column"] for f in top) == sorted(wanted), "the top filters are exactly the wizard's grouping columns"
    assert all(f["label"] == shown[f["column"]][0] for f in top), "each carries the label the Work list shows"
    assert [g["column"] for g in page["grouping"]["group_by"]] == wanted, "the chip names the same columns"
    work = {f["column"]: f for f in shell_sql.list_column_filters(page)}
    assert all(work[c]["type"] == "multi_select" for c in wanted), "the Work list filters the same columns"


@pytest.mark.parametrize("picked", ["all", "custom", "channel, all", ""])
def test_req012_no_wizard_grouping_gives_no_grouping_filters(agent_ns, picked):
    page = agent_ns["implement_app_page"](returns_page(), "N09-U03", {}, "main.shop.returns_out", wizard_setting(picked), shell_sql=shell_sql)
    assert "grouping" not in page
    assert [f for f in shell_sql.list_column_filters(page) if f.get("grouping")] == []


def test_req012_a_saved_data_groups_setting_moves_the_top_filters_at_run_time():
    shell_core = sys.modules.get("shell_core") or __import__("shell_core")
    stub = types.SimpleNamespace(assumption_rows=lambda ws, who, page: [{"name": "group_by", "text_value": "return_reason"}])
    page = dict(returns_page(), settings=[{"name": "group_by", "kind": "choice", "default": "channel"}])
    live = shell_core.Shell.live_grouping(stub, None, "someone", copy.deepcopy(page))
    top = [f["column"] for f in shell_sql.list_column_filters(live) if f.get("grouping")]
    assert top == ["return_reason"]
