import pathlib
import types

import _agentload

LIB = pathlib.Path(__file__).resolve().parents[1] / "agent" / "inspire_lib.py"
VIEW = "main.inspire.scope_v1"
DEFINITION = "CREATE OR REPLACE VIEW main.inspire.scope_v1 AS SELECT 1 AS a"


def _ns():
    return _agentload._exec_agent(LIB.read_text(encoding="utf-8"), str(LIB))


def _run(ns, audience_error):
    sql, grants = [], []
    cls = ns["DatabricksInspire"]
    worker = types.SimpleNamespace(
        spark=types.SimpleNamespace(sql=lambda text: sql.append(text)),
        logger=types.SimpleNamespace(info=lambda *a, **k: None, warning=lambda *a, **k: None),
        _implement_app_target_name=lambda context: "the-app",
        _implement_drop_candidates=lambda context: [],
        _implement_drop_versioned=lambda context, name: [],
    )

    def audience(app_name, views, reasons, permissions, ran=None):
        if audience_error:
            return [], [f"App: could not read who may open the App {app_name}"]
        grants.append(list(views))
        return [{"name": "someone"}], []

    worker._implement_app_audience_grants = audience
    context = {"uc_id": "uc", "spec": {"outputs": {"app_access": "user"}}, "app_host": {"name": "the-app"},
               "live_views": {VIEW: DEFINITION}}
    notes = cls._implement_restore_live_views(worker, context, "app")
    return notes, sql, grants, context


def test_failed_build_puts_views_back_and_grants_the_audience():
    notes, sql, grants, context = _run(_ns(), False)
    assert notes == [] and len(sql) == 1 and "SELECT 1 AS a" in sql[0]
    assert grants == [[VIEW]] and context["live_views"] == {}


def test_failed_build_reports_an_audience_it_could_not_regrant():
    notes, sql, grants, context = _run(_ns(), True)
    assert len(sql) == 1 and grants == []
    assert len(notes) == 1 and "could not be put back" in notes[0]
    assert context["live_views"] == {VIEW: DEFINITION}
