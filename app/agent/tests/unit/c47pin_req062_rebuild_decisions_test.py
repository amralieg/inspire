"""REQ-062 pin: a rebuild never drops the decision list (records dataset, layout and decisions option survive)."""
from rc7_gapsA_rebuild_decisions_test import test_a_look_only_rebuild_redeploys_the_held_decision_list_with_its_records_and_decisions as _rebuild


def test_req062_look_only_rebuild_keeps_the_decision_list(agent_ns, tmp_path, monkeypatch):
    _rebuild(agent_ns, tmp_path, monkeypatch)


# REQ-062 part 2: the three other ways a look-only rebuild could drop the list (rename, new spec options, sibling pages). Written against
# the current code, they pass: no failing case was found for the look-only path (see walks/c119/c119a4b.md).
import copy  # noqa: E402
from rc7_gapsA_rebuild_decisions_test import _decision_page, _app_shell, _inspire, FakeSpark  # noqa: E402


def _restyle(agent_ns, tmp_path, monkeypatch, held_mut=None, extra_pages=(), use_case_name=None, spec_opts=None):
    payload, modules = _app_shell(agent_ns, tmp_path)
    inst = _inspire(agent_ns, FakeSpark()); own = "n04_u05"
    held = _decision_page(agent_ns, own)
    if held_mut: held_mut(held)
    monkeypatch.setattr(inst, "_implement_app_own_page", lambda c, h: own, raising=False)
    monkeypatch.setattr(inst, "_implement_emit", lambda *a, **k: "step", raising=False)
    red = []
    monkeypatch.setattr(inst, "_implement_app_redeploy", lambda *a, **k: red.append(a) or ({}, [], {"kind": "delta"}), raising=False)
    options = {"decisions": True, "modify": True, "replace_edits": False, "alerts": False}
    host = {"merged": False, "name": "x", "pages": [*copy.deepcopy(list(extra_pages)), copy.deepcopy(held)], "settings": {"genie": {"space_id": ""}, "options": dict(options)}, "info": [], "notes": []}
    outs = {"app_look": {"style": "a", "layout": "sidebar", "palette": "default", "theme": "light"}, "app_purpose": "x"}
    if spec_opts: outs["app_options"] = spec_opts
    ctx = {"uc_id": "N04-U05", "job_id": None, "use_case": {"use_case_kind": "driver_breakdown", "app_layout": "performance_explainer"},
           "spec": {"outputs": outs, "use_case_name": use_case_name}, "key": ("4242", "N04-U05", 3), "allowed": []}
    inst._implement_app_restyle(ctx, host, {}, modules)
    return held, red

def test_req062_a_renamed_look_only_rebuild_keeps_the_decision_list(agent_ns, tmp_path, monkeypatch):
    held, red = _restyle(agent_ns, tmp_path, monkeypatch, use_case_name="New name")
    p = red[0][3][-1]
    assert p["records"] == held["records"] and p["datasets"] == held["datasets"], p

def test_req062_look_only_rebuild_keeps_decisions_whatever_the_new_spec_options_say(agent_ns, tmp_path, monkeypatch):
    held, red = _restyle(agent_ns, tmp_path, monkeypatch, spec_opts={"decisions": False})
    assert red[0][2]["options"]["decisions"] is True

def test_req062_look_only_rebuild_keeps_the_decision_list_beside_other_pages(agent_ns, tmp_path, monkeypatch):
    other = {"id": "other", "title": "O", "layout": "performance_explainer"}
    held, red = _restyle(agent_ns, tmp_path, monkeypatch, extra_pages=[other])
    assert red[0][3][-1]["records"] == held["records"]
