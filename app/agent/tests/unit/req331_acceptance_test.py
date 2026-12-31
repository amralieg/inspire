import os
import sys
import types

import _agentload
from v140_implement_test import FakeSpark, _inspire

SERVER = os.path.join(_agentload.ROOT, "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402

SHIPPED = os.path.join(_agentload.ROOT, "agent", "inspire_generate.ipynb")
APP = "inspire-live-walk-customer-5"
SOURCE = f"/Users/someone@example.com/inspire/apps/{APP}"
_NS = {}
GROUPING = {"columns": ["transaction_type"], "one_model": False, "chosen_by": "person", "default": "transaction_type"}
CORE = [{"name": "group_by", "default": "transaction_type", "allowed": "transaction_type"}]


def swapped():
    return {"status": "built", "changes": [], "widgets": [
        {"name": "group_by", "default": "all", "type": "dropdown", "choices": ["all", "transaction_type"]}]}


def _shipped():
    if "ns" not in _NS:
        try:
            _NS["ns"] = _agentload.fresh_agent_namespace(SHIPPED)
        except RuntimeError as error:
            raise AssertionError(f"the shipped Implement notebook never builds the MVP: {error}")
    return _NS["ns"]


class _Workspace:
    def __init__(self):
        self.asked = []

    def export(self, path, format=None):
        self.asked.append(path)
        raise RuntimeError(f"Path ({path}) doesn't exist.")


class _Client:
    def __init__(self):
        self.workspace = _Workspace()


def _host(ns):
    if not hasattr(ns["workspace"], "ExportFormat"):
        ns["workspace"].ExportFormat = types.SimpleNamespace(AUTO="AUTO")
    inst = _inspire(ns, FakeSpark(responder=lambda statement: []))
    inst.w_client = _Client()
    inst._implement_root_dir = "/Users/someone@example.com/inspire"
    app = {"name": APP, "description": inst._implement_app_owner_tag("N02-U01") + " Merge duplicate customer records",
           "default_source_code_path": SOURCE}
    inst._implement_api = lambda method, path, **kwargs: app
    context = {"spec": {"outputs": {"app": True}}, "uc_id": "N02-U01", "key": (5150, "N02-U01", 1),
               "use_case": {"No": "N02-U01", "Name": "Merge duplicate customer records"}}
    return inst, inst._implement_app_host(context, shell_core, APP)


def test_an_mvp_build_whose_app_has_no_source_yet_goes_on_to_the_grouping_check_instead_of_stopping():
    ns = _shipped()
    try:
        inst, host = _host(ns)
    except ns["ImplementBlocked"] as error:
        raise AssertionError(f"the MVP build stopped before it could keep the chosen grouping: {error}")
    assert inst.w_client.workspace.asked and inst.w_client.workspace.asked[0].startswith(SOURCE)
    assert host["name"] == APP and host["source"] == SOURCE and host["pages"] == [] and not host["merged"], host


def test_a_repair_that_swaps_the_chosen_grouping_is_put_back_or_stops_with_a_plain_reason():
    ns = _shipped()
    pinned = ns["implement_choice_pinned"](CORE, None, None, GROUPING)
    moved = ns["implement_choice_changes"]([swapped()], pinned)
    assert moved == ["the grouping from transaction_type to all"], moved
    fixes = ns["implement_widget_default_fixes"](swapped(), CORE, pinned)
    assert [(w["name"], held, want) for w, held, want in fixes] == [("group_by", "all", "transaction_type")], fixes
    text = ns["implement_choice_refusal"](GROUPING, moved)
    assert text.startswith("could not group by transaction_type: a repair tried to change it"), text
    assert text.endswith("change the grouping on the Run page"), text
