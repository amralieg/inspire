"""REQ-232: Settings Save on a published per-user App returned 403 because the App identity held no MODIFY on its own settings table.
Re-run under the row's own name: the per-user publish grants SELECT and MODIFY on the Settings companion table only (the result table
stays decisions-only), and uninstall revokes every grant."""
from v164_settings_decisions_test import (  # noqa: F401
    test_a_per_user_app_service_principal_gets_read_and_modify_on_its_settings_table_only,
    test_the_app_service_principal_gets_and_on_uninstall_loses_the_settings_table_grant,
)


def _granted(agent_ns, stub_sibling):
    from v150_app_owners_access_test import Catalog
    from v164_settings_decisions_test import _inspire
    spark = Catalog(schema=[("entity_id", "string"), ("priority_tier", "string")])
    inst = _inspire(agent_ns, spark)
    if stub_sibling:
        inst._implement_app_sibling_access = lambda *a, **k: []
    inst._implement_app_write_grants("main.inspire.churn_out", "sp-7", {}, [], [], settings=True, per_user=True)
    return [s for s in spark.statements if s.startswith("GRANT") and " ON TABLE " in s]


def test_req232_must_keep_real_grant_path_gives_modify_on_the_settings_table(agent_ns):
    assert "GRANT MODIFY ON TABLE `main`.`inspire`.`churn_out_assumptions` TO `sp-7`" in _granted(agent_ns, False)


def test_req232_must_fail_planted_grant_path_without_the_sibling_grant_leaves_no_modify(agent_ns):
    assert "GRANT MODIFY ON TABLE `main`.`inspire`.`churn_out_assumptions` TO `sp-7`" not in _granted(agent_ns, True)
