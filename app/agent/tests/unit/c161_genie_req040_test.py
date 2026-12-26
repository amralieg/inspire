import json

from v141_app_shell_test import PAGE, shell
from v236_waiting_for_access_test import reading_page


def test_partial_permission_failure_replaces_cards_with_the_waiting_page(tmp_path):
    app, _sp_ws, _user_ws, _made = shell(tmp_path, pages=[reading_page()])
    app.settings["unread_owners"] = {"main.s.orders": "data-eng"}
    app.page_data = lambda *args, **kwargs: {
        "kpis": {"readable": {"value": 4}},
        "charts": {},
        "tables": {},
        "errors": {"chart:blocked": "No access to main.s.orders"},
    }
    status, body = app.handle("POST", "page", {}, {}, json.dumps({"page": PAGE["id"]}).encode())
    assert status == 200
    assert body["state"] == "waiting_for_access"
    assert body["owners"] == ["data-eng"]
    assert body["detail"] == "No access to main.s.orders"
