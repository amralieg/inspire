"""REQ-AUD-10: a failed App tile asks the AI what to do with the error and the failing SQL, and the repaired tile is served on the same load."""
from types import SimpleNamespace

import shell_agent
import shell_core
import shell_db
from v141_app_shell_test import PAGE, ShapedWorkspace, app_dir

ERROR = "[UNRESOLVED_COLUMN.WITH_SUGGESTION] column nope cannot be resolved"


def test_the_error_and_the_failing_sql_are_what_the_model_is_asked_to_fix():
    seen = {}

    def complete(ws, who, turn, payload, timeout=None):
        seen["user"] = payload["messages"][1]["content"]
        seen["system"] = payload["messages"][0]["content"]
        return {"content": '{"sql": "SELECT 1 AS fixed", "said": "renamed a column"}'}

    agent = SimpleNamespace(complete=complete)
    sql, said = shell_agent.Agent.repair_sql(agent, None, "u", "p1", ERROR, "SELECT nope FROM t", {"t": ["amount"]})
    assert ERROR in seen["user"] and "SELECT nope FROM t" in seen["user"] and "amount" in seen["user"]
    assert (sql, said) == ("SELECT 1 AS fixed", "renamed a column")


def test_a_broken_tile_on_page_load_is_repaired_and_served_in_the_same_response(tmp_path):
    kpi = PAGE["kpis"][0]
    dataset = next(d for d in PAGE["datasets"] if d["name"] == kpi["dataset"])
    old = dataset["sql"]
    asked = []
    healed = old + " WHERE 1 = 1"

    def shape(sql):
        if old in sql and "WHERE 1 = 1" not in sql:
            return shell_db.QueryError(ERROR)
        return None

    ws = ShapedWorkspace(shape)
    s = shell_core.Shell(app_dir(tmp_path, pages=[PAGE]), env={"DATABRICKS_WAREHOUSE_ID": "wh1"}, sp_factory=lambda: ws, user_factory=lambda h, t: ws)
    s.read_tables = lambda sql: {"main.pricing.loss_trend"}
    s.agent = SimpleNamespace(repair_sql=lambda w, who, page_id, error, sql, columns: asked.append((error, sql)) or (healed, "renamed a column"))
    out = s.page_data({}, PAGE["id"], {})
    assert asked and asked[0][0] == ERROR and asked[0][1] == old, "the model is given the error and the failing sql"
    assert f"kpi:{kpi['id']}" in out["fixed"] and not any(k.startswith("kpi:") and k == f"kpi:{kpi['id']}" for k in out["errors"])
    assert kpi["id"] in out["kpis"]
