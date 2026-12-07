"""REQ-197: a rebuild (v7) that fails to publish leaves the live App (v6) reading its data: its views keep their definitions and grants.

Drives the real publish path (_implement_publish_views) and the failure path (_implement_restore_live_views). Under vibe keep the v7
build writes versioned views and never touches the live ones; under vibe remove the live views are rewritten, then put back and granted.
"""
import logging

LIVE = "inspire_kinds_rc7._inspire.inspire_kinds_rc7__inspire_sales_transactions__n01_u01__implement_scope"
SOURCE = "`inspire_kinds_rc7`.`_inspire`.`sales_transactions_raw`"
REASONS = "inspire_kinds_rc7._inspire.inspire_results__signal__n01_u01__implement_scope"
APP = "inspire-scratch-app"
READER = "audience.person@example.com"
LIVE_V6 = ("CREATE VIEW `inspire_kinds_rc7`.`_inspire`.`inspire_kinds_rc7__inspire_sales_transactions__n01_u01__implement_scope` "
           "(`amount`) AS SELECT amount FROM `inspire_kinds_rc7`.`_inspire`.`sales_transactions_raw` WHERE v = 6")
ACL = {"access_control_list": [{"user_name": READER, "all_permissions": [{"permission_level": "CAN_USE"}]}]}


class FakeResult:
    def __init__(self, rows):
        self._rows = rows

    def collect(self):
        return self._rows


class FakeSpark:
    def __init__(self):
        self.statements = []

    def sql(self, statement):
        self.statements.append(statement)
        if statement.startswith("SHOW CREATE TABLE "):
            return FakeResult([[LIVE_V6]])
        return FakeResult([])


def _scopes():
    ref = ".".join(f"`{p}`" for p in LIVE.split("."))
    return {LIVE: {"view": LIVE, "view_ref": ref, "source": SOURCE, "view_sql": f"CREATE OR REPLACE VIEW {ref} AS SELECT amount, 7 FROM {SOURCE}",
                   "ready": False}}


def _obj(agent_ns, spark):
    obj = agent_ns["DatabricksInspire"].__new__(agent_ns["DatabricksInspire"])
    obj.spark = spark
    obj.logger = logging.getLogger("req197")
    obj._implement_api = lambda method, path, body=None: ACL
    obj._implement_access_rows = lambda table: []
    return obj


def _context(**extra):
    base = {"uc_id": "N01-U01", "key": (1, "N01-U01", 7), "reasons_view": REASONS, "permissions": [],
            "spec": {"outputs": {"app_access": "user"}}, "app_host": {"name": APP}}
    base.update(extra)
    return base


def _on_live(statement):
    return LIVE.split(".")[-1] + "`" in statement or LIVE.split(".")[-1] + " " in statement or statement.endswith(LIVE.split(".")[-1])


def test_a_failed_keep_rebuild_never_touches_the_live_views_the_v6_app_reads(agent_ns):
    spark = FakeSpark()
    obj = _obj(agent_ns, spark)
    context = _context(side=("app",))

    obj._implement_publish_views(context, _scopes(), "app")  # v7 publish writes its own versioned views
    versioned = context["versioned_views"]["app"]
    assert versioned and all(v.endswith("__v7") for v in versioned)
    assert obj._implement_restore_live_views(context, "app") == []  # the v7 build fails before its App is written

    live_writes = [s for s in spark.statements if _on_live(s) and not s.startswith("SHOW CREATE")
                   and not any(v.split(".")[-1] in s for v in versioned)]
    assert live_writes == [], "the live views keep their definitions and their SELECT grants: nothing rewrote, dropped or revoked them"
    assert not any(s.startswith("REVOKE") for s in spark.statements)
    assert any(s.startswith("DROP VIEW") and versioned[0].split(".")[-1] in s for s in spark.statements), "the failed v7 copy is dropped"


def test_a_failed_replace_rebuild_puts_the_live_views_back_and_grants_the_reader_again(agent_ns):
    spark = FakeSpark()
    obj = _obj(agent_ns, spark)
    context = _context()

    obj._implement_publish_views(context, _scopes(), "app")  # the rebuild rewrote the live view with v7
    assert obj._implement_restore_live_views(context, "app") == []  # and failed before the App was written

    restore = [i for i, s in enumerate(spark.statements) if s.startswith("CREATE OR REPLACE VIEW") and "v = 6" in s]
    grants = [i for i, s in enumerate(spark.statements) if s.startswith("GRANT SELECT ON TABLE") and f"TO `{READER}`" in s and LIVE.split(".")[-1] in s]
    assert restore, "the v6 definition is put back"
    assert grants and grants[-1] > restore[-1], "the reader holds SELECT on the live view again"
