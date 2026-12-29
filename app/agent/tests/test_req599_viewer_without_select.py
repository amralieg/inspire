import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
UNIT = os.path.join(HERE, "unit")
SERVER = os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")
for path in (UNIT, SERVER):
    if path not in sys.path:
        sys.path.insert(0, path)

import shell_core  # noqa: E402
import shell_db  # noqa: E402
from v141_app_shell_test import SETTINGS, call, shell  # noqa: E402
from v236_waiting_for_access_test import reading_page  # noqa: E402

DENIED = "[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table 'main.s.orders'."
VIEWER = {"x-forwarded-access-token": "tok-viewer", "x-forwarded-email": "viewer@example.com"}
BODY = {"page": "n01_u05", "filters": {}}


def user_settings():
    return dict(SETTINGS, auth="user", sources=["main.s.orders"])


def test_t_599_01_a_viewer_without_select_sees_request_access_and_no_data(tmp_path):
    s, sp_ws, user_ws, _made = shell(tmp_path, user_settings(), pages=[reading_page()])
    plain = user_ws.run_sql

    def run_sql(warehouse, sql, params, limit=5000):
        if "LIMIT 0" in sql:
            raise shell_db.QueryError(DENIED)
        return plain(warehouse, sql, params, limit)

    user_ws.run_sql = run_sql
    status, out = call(s, "POST", "page", headers=VIEWER, body=BODY)
    assert status == 403, (status, out)
    assert out.get("state") == "waiting_for_access", json.dumps(out)[:400]
    assert out["request"] == "person"
    assert out["tables"] == ["main.s.orders"]
    assert out["permissions"] and out["permissions"][0]["principal"] == "viewer@example.com"
    assert any("GRANT SELECT" in g for g in out["permissions"][0]["statements"])
    assert "no data" in out["error"]
    for key in ("kpis", "charts", "rows", "cards", "page"):
        assert key not in out, key
    assert not [q for q in user_ws.sql if "LIMIT 0" not in q[0]], "no data query ran as the viewer"
    assert sp_ws.sql == [] and s.user_factory is not None, "the service principal never read data for the viewer"


def test_t_599_01_a_viewer_who_can_read_the_tables_gets_the_page(tmp_path):
    s, sp_ws, user_ws, _made = shell(tmp_path, user_settings(), pages=[reading_page()])
    status, out = call(s, "POST", "page", headers=VIEWER, body=BODY)
    assert status == 200 and out.get("state") != "waiting_for_access", (status, json.dumps(out)[:300])
    assert any("LIMIT 0" in q[0] for q in user_ws.sql) and sp_ws.sql == []
    assert shell_core.WAITING_FOR_ACCESS not in json.dumps(out)
