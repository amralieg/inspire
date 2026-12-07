"""W61 / REQ-806 install safety: the table migrations an install triggers (the agent runs them on its first run after an install).

* Reinstall of version N over data written by N+1: the migration only adds or renames legacy columns, so a column
  a newer version wrote is never dropped, renamed or retyped.
* A skip-version upgrade (v1.5 -> current) applies every legacy rename first, then every missing column, in one pass.
"""
import re

import pytest

import _agentload  # noqa: F401
from v120_artifacts_support import FakeSpark
from v120_artifacts_tracking_test import _tracking_obj
from v130_ailogs_test import _writer


class Table:
    """A table that answers DESCRIBE and applies RENAME / ADD COLUMN; keeps every statement it was sent."""

    def __init__(self, columns):
        self.columns = list(columns)
        self.altered = []

    def __call__(self, statement):
        if statement.startswith("DESCRIBE TABLE"):
            return [{"col_name": c} for c in self.columns]
        if statement.startswith("ALTER TABLE"):
            self.altered.append(statement)
            rename = re.search(r"RENAME COLUMN `?(\w+)`? TO `?(\w+)`?", statement)
            add = re.search(r"ADD COLUMN `?(\w+)`? ", statement)
            if rename:
                self.columns[self.columns.index(rename.group(1))] = rename.group(2)
            elif add:
                self.columns.append(add.group(1))
            else:
                raise AssertionError(f"a migration may only rename or add: {statement}")
        return []


def test_tracking_n_over_n_plus_one_keeps_every_newer_column(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    newer = ["session_id", "id"] + [c for c, _ in cls._TRACKING_MIGRATION_COLUMNS] + ["column_from_next_version", "another_newer"]
    table = Table(newer)
    obj = _tracking_obj(agent_ns, FakeSpark(responder=table))
    assert obj._migrate_tracking_table_schema() == []
    assert table.altered == [], "a table that already holds every column is not altered"
    assert table.columns == newer
    assert not [s for s in obj.spark.statements if re.search(r"\b(DROP|SET TBLPROPERTIES|ALTER COLUMN)\b", s, re.I)]


def test_tracking_n_over_n_plus_one_with_a_legacy_name_beside_newer_columns(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    older_start = ["session_id", "id", "generated_sql", "column_from_next_version"]
    table = Table(older_start)
    obj = _tracking_obj(agent_ns, FakeSpark(responder=table))
    obj._migrate_tracking_table_schema()
    assert "column_from_next_version" in table.columns
    assert not any("column_from_next_version" in s for s in table.altered)
    assert set(c for c, _ in cls._TRACKING_MIGRATION_COLUMNS) <= set(table.columns)


def test_tracking_skip_version_upgrade_renames_then_adds_every_column(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    v15 = ["session_id", "id", "generated_sql", "sql_generated", "business_domain", "idea_theme"]
    table = Table(v15)
    obj = _tracking_obj(agent_ns, FakeSpark(responder=table))
    added = obj._migrate_tracking_table_schema()
    wanted = [c for c, _ in cls._TRACKING_MIGRATION_COLUMNS]
    assert set(wanted) <= set(table.columns), sorted(set(wanted) - set(table.columns))
    assert "generated_sql" not in table.columns and "sql_generated" not in table.columns
    kinds = [("rename" if "RENAME" in s else "add") for s in table.altered]
    assert kinds == sorted(kinds, key=lambda k: k == "add"), "every rename is applied before the first add"
    assert sorted(added) == sorted(c for c in wanted if c not in v15 and c not in ("notebook_path", "generated"))
    assert len(table.altered) == len(set(table.altered)), "no change is applied twice"


def test_tracking_migration_is_idempotent(agent_ns):
    table = Table(["session_id", "id", "generated_sql"])
    obj = _tracking_obj(agent_ns, FakeSpark(responder=table))
    obj._migrate_tracking_table_schema()
    done = list(table.altered)
    assert obj._migrate_tracking_table_schema() == []
    assert table.altered == done


def test_session_table_n_over_n_plus_one_and_skip_version(agent_ns, tmp_path, monkeypatch):
    newer = Table(["session_id", "business_name", "column_from_next_version"])
    writer = _writer(agent_ns, FakeSpark(responder=newer), tmp_path, monkeypatch)
    writer._migrate_session_table_schema()
    assert "column_from_next_version" in newer.columns
    assert not any("column_from_next_version" in s for s in newer.altered)
    again = len(newer.altered)
    writer._migrate_session_table_schema()
    assert len(newer.altered) == again, "a second pass changes nothing"
    assert {"discovery_type", "strategic_context", "table_scope", "pending_artifacts", "enriched_value_chain"} <= set(newer.columns)
    assert writer._session_missing_columns == set()
