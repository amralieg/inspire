"""REQ-268: every object the App reads (the implement_scope view and the reasons view) is granted to the App principal, not only to the builder."""
from rc2a_user_app_grant_test import CATALOG, SCHEMA_NAME, VIEW, REASONS, FakeSpark, _build


def _statements(agent_ns, mode, api_reply):
    spark = FakeSpark()
    obj = _build(agent_ns, spark)
    obj._implement_api = lambda method, path, query=None, **kw: api_reply
    status = {"app": {"access_mode": mode, "views": [VIEW], "reasons_view": REASONS}}
    assert obj._implement_regrant_app_readers({}, status, "riverside-assets") == []
    return spark.statements


def test_a_service_principal_app_gets_select_on_every_view_it_reads(agent_ns):
    """Fail-pre (REQ-268): the view granted SELECT only to the builder; the App principal must hold SELECT on both views it reads."""
    statements = _statements(agent_ns, "sp", {"service_principal_client_id": "sp-1"})
    for view in ("orders_scope_view", "reasons_scope_view"):
        assert f"GRANT SELECT ON TABLE `{CATALOG}`.`{SCHEMA_NAME}`.`{view}` TO `sp-1`" in statements, statements


def test_a_service_principal_app_is_never_granted_to_the_wrong_principal(agent_ns):
    """Must-keep: every grant goes to the App principal alone."""
    statements = _statements(agent_ns, "sp", {"service_principal_client_id": "sp-1"})
    assert statements and all(s.endswith("TO `sp-1`") for s in statements), statements
