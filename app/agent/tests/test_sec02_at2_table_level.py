"""SEC-02 AT2-shell (F9; REQ-518), corrected by REQ-408 (D-C62-13, owner ask: add SELECT on the schema, not on each table): a read refusal in
the MVP App asks for one SELECT on the schema of the tables named. The copy text, the Request for Access payload and the write-refusal
dialog are schema level. USE CATALOG and USE SCHEMA stay.

Seam: shell_core.coarse_grants via rfa_requests, Shell.write_refusal and Shell.access_found."""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
UNIT = os.path.join(HERE, "unit")
SERVER = os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")
for path in (UNIT, SERVER):
    if path not in sys.path:
        sys.path.insert(0, path)

import shell_core  # noqa: E402
from v141_app_shell_test import SETTINGS, FakeWorkspace, app_dir  # noqa: E402

WHO = "ana@example.com"
TABLES = ["main.pricing.loss_trend", "main.pricing.loss_desk_out"]
TABLE_READ = re.compile(r"\b(SELECT|READ METADATA) ON TABLE\b", re.I)


def grants():
    return [g for t in TABLES for g in shell_core.access_grants(t, WHO)]


def test_AT2_the_copy_text_names_one_select_on_the_schema():
    out = shell_core.coarse_grants(grants())
    assert [g for g in out if TABLE_READ.search(g)] == [], f"AT2: a read refusal asks per table: {out}"
    assert out.count(f"GRANT SELECT ON SCHEMA `main`.`pricing` TO `{WHO}`") == 1, f"AT2: one schema SELECT: {out}"
    assert f"GRANT USE SCHEMA ON SCHEMA `main`.`pricing` TO `{WHO}`" in out, f"AT2: USE SCHEMA stays, once: {out}"


def test_AT2_the_rfa_payload_asks_on_the_schema_securable():
    reqs = shell_core.rfa_requests(grants())
    assert [r for r in reqs if r["securable"]["type"] == "TABLE"] == [], f"AT2: the RfA names a table: {reqs}"
    schemas = [r["securable"]["full_name"] for r in reqs if r["securable"]["type"] == "SCHEMA" and "SELECT" in r["permissions"]]
    assert schemas == ["main.pricing"], f"AT2: the RfA names the schema once: {reqs}"


def test_AT2_the_write_refusal_dialog_is_schema_level(tmp_path):
    s = shell_core.Shell(app_dir(tmp_path, dict(SETTINGS)), env={"DATABRICKS_WAREHOUSE_ID": "wh1", "DATABRICKS_HOST": "dbc-1.example.com"},
                         sp_factory=FakeWorkspace, user_factory=lambda host, token: FakeWorkspace())
    body = s.write_refusal({"x-forwarded-email": WHO}, f"PERMISSION_DENIED: User does not have SELECT on Table '{TABLES[0]}'")
    statements = [g for e in body.get("permissions") or [] for g in e.get("statements") or []]
    assert statements, f"AT2: the dialog offers grants: {body}"
    assert [g for g in statements if TABLE_READ.search(g)] == [], f"AT2: the write-refusal dialog asks per table: {statements}"
    assert f"GRANT SELECT ON SCHEMA `main`.`pricing` TO `{WHO}`" in statements, statements


def test_AT2_control_write_grants_and_non_uc_lines_pass_through_unchanged():
    lines = [f"GRANT MODIFY ON TABLE `main`.`pricing`.`loss_trend` TO `{WHO}`", "Ask the workspace admin for CAN USE on the warehouse"]
    assert shell_core.coarse_grants(lines) == lines
