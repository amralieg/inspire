"""REQ-232 (PRESENT): a per-user App's identity gets SELECT and MODIFY on its own Settings companion table only.
Must-keep: the real _implement_app_write_grants. Must-fail: a stub with the pre-fix behaviour (SELECT only) is caught by the same check."""
from v120_artifacts_support import FakeSpark
from v140_implement_test import _inspire

SETTINGS = "`main`.`inspire`.`churn_out_assumptions`"


def _granted(agent_ns, grants=None):
    from v150_app_owners_access_test import Catalog
    spark = Catalog(schema=[("entity_id", "string"), ("priority_tier", "string")])
    inst = _inspire(agent_ns, spark)
    if grants:
        inst._implement_app_write_grants = lambda table, sp, options, rows, ran=None, **kw: grants(spark, table, sp)
    inst._implement_app_write_grants("main.inspire.churn_out", "sp-7", {}, [], [], settings=True, per_user=True)
    return [s for s in spark.statements if s.startswith("GRANT") and " ON TABLE " in s]


def _ok(granted):
    return ("GRANT MODIFY ON TABLE %s TO `sp-7`" % SETTINGS in granted
            and not any("churn_out`" in s and "MODIFY" in s for s in granted))


def test_req232_real_code_grants_modify_on_settings_only(agent_ns):
    assert _ok(_granted(agent_ns))


def test_req232_planted_select_only_grants_are_caught(agent_ns):
    def select_only(spark, table, sp):
        spark.statements.append("GRANT SELECT ON TABLE %s TO `%s`" % (SETTINGS, sp))
        return []
    assert not _ok(_granted(agent_ns, select_only))


def test_req232_planted_result_table_modify_is_caught(agent_ns):
    def too_much(spark, table, sp):
        spark.statements += ["GRANT MODIFY ON TABLE %s TO `%s`" % (SETTINGS, sp), "GRANT MODIFY ON TABLE `main`.`inspire`.`churn_out` TO `%s`" % sp]
        return []
    assert not _ok(_granted(agent_ns, too_much))
