import json
import types

import pytest

from v120_artifacts_support import FakeSpark
from v140_implement_test import _app_shell, _churn_page, _inspire, _output_context
from v141_app_shell_test import FakeWorkspace


def _one_page_app(agent_ns, tmp_path, break_page):
    payload, modules = _app_shell(agent_ns, tmp_path)
    core = modules["shell_core"]
    page = agent_ns["implement_app_page"](_churn_page(agent_ns), "N01-U01", {})
    break_page(page)
    settings = agent_ns["implement_app_settings"](core.SETTINGS_VERSION, "N01-U01 Predict churn", [page["id"]], None, "off", "t",
                                                  {"app_access": "sp", "app_options": {"decisions": False}})
    files = agent_ns["implement_app_source"](payload["files"], core.SETTINGS_FILE, core.PAGES_DIR, settings, [page])
    inst = _inspire(agent_ns, FakeSpark())
    inst.w_client = types.SimpleNamespace(config=types.SimpleNamespace(host="https://h/", authenticate=lambda: {"Authorization": "Bearer i"}))
    inst._implement_app_warehouse = lambda context: "wh1"
    fake = FakeWorkspace()
    modules = dict(modules, shell_db=types.SimpleNamespace(Workspace=lambda host, headers: fake, QueryError=modules["shell_db"].QueryError))
    work = tmp_path / "work"
    work.mkdir()
    return inst, files, modules, page, core, str(work)


def _break_chart(index):
    def change(page):
        page["charts"][index]["dataset"] = "not_a_dataset"
    return change


def test_one_broken_chart_of_a_one_page_app_is_left_out_and_the_app_is_built(agent_ns, tmp_path):
    inst, files, modules, page, core, work = _one_page_app(agent_ns, tmp_path, _break_chart(0))
    chart = page["charts"][0]["id"]
    problems = inst._implement_app_check(work, files, modules, "wh1")
    assert problems and all(p.startswith(f"page {page['id']}: ") for p in problems), problems
    assert not any("no page is left" in p for p in problems), problems
    context = _output_context(agent_ns)
    inst._implement_page_check(context, "App", work, files, modules, page, [page])
    written = json.loads(files[f"{core.PAGES_DIR}/{page['id']}.json"])
    assert chart not in [c["id"] for c in written["charts"]] and written["charts"], written["charts"]
    assert chart not in [c["id"] for c in page["charts"]]
    assert any("not_a_dataset" in note or "left out" in note for note in context["check_notes"]["App"]), context["check_notes"]
    assert inst._implement_app_check(work, files, modules, "wh1") == []


def test_a_one_page_app_whose_every_chart_is_broken_is_still_refused_for_its_charts(agent_ns, tmp_path):
    def every(page):
        for chart in page["charts"]:
            chart["dataset"] = "not_a_dataset"
    inst, files, modules, page, _core, work = _one_page_app(agent_ns, tmp_path, every)
    with pytest.raises(Exception) as raised:
        inst._implement_page_check(_output_context(agent_ns), "App", work, files, modules, page, [page])
    assert "charts" in str(raised.value) and "no page is left" not in str(raised.value)


def test_a_page_wide_problem_of_a_one_page_app_still_refuses_it(agent_ns, tmp_path):
    inst, files, modules, page, _core, work = _one_page_app(agent_ns, tmp_path, lambda p: p.update(icon="not-an-icon"))
    with pytest.raises(Exception) as raised:
        inst._implement_page_check(_output_context(agent_ns), "App", work, files, modules, page, [page])
    assert "icon" in str(raised.value)
