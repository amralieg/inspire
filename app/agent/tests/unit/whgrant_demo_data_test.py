import pathlib
import re
import sys
import types

DEMO = pathlib.Path(__file__).resolve().parents[2].parent / "dbx_generate_demo_data.py"


def _grant_function():
    text = DEMO.read_text()
    found = re.search(r"^def (_grant_warehouse_\w+)\(.*?(?=^def )", text, re.S | re.M)
    assert found, "the demo data notebook grants the App principal on the warehouse"
    return found.group(1), found.group(0)


def test_demo_data_grant_leaves_the_app_principal_at_can_manage_and_touches_no_other_entry(monkeypatch):
    sent = []

    def patch(url, headers=None, json=None, timeout=None):
        sent.append((url, json))
        return types.SimpleNamespace(status_code=200, text="")

    monkeypatch.setitem(sys.modules, "requests", types.SimpleNamespace(patch=patch, put=lambda *a, **k: sent.append(("PUT", k))))
    name, source = _grant_function()
    ns = {"_notebook_api_context": lambda: ("https://h", "t")}
    exec(source, ns)
    ns[name]("sp-1", "wh1")
    assert sent == [("https://h/api/2.0/permissions/sql/warehouses/wh1",
                     {"access_control_list": [{"service_principal_name": "sp-1", "permission_level": "CAN_MANAGE"}]})]
