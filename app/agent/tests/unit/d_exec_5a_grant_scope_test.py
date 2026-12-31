"""D-EXEC-5A (Amr): Inspire's own automatic grants stay exact per table; only the SQL an admin is asked to run (dialog, Copy, RfA) is coarse."""
from v141_app_shell_test import shell  # noqa: F401


def test_d_exec_5a_automatic_grants_are_exact_per_table(agent_ns):
    tables = ["c.s.t1", "c.s.t2"]
    auto = agent_ns["inspire_read_grants"](tables, "me@example.com")
    assert any("ON TABLE `c`.`s`.`t1`" in g for g in auto) and any("ON TABLE `c`.`s`.`t2`" in g for g in auto), auto
    assert not any(" ON SCHEMA " in g and "SELECT" in g for g in auto), auto
    scope = agent_ns["implement_scope_grant_statements"]("c.s.v", "app-sp")
    assert any("ON TABLE `c`.`s`.`v`" in g for g in scope), scope


def test_d_exec_5a_the_admin_dialog_entry_is_coarse(agent_ns):
    auto = agent_ns["inspire_read_grants"](["c.s.t1", "c.s.t2"], "me@example.com")
    entry = agent_ns["implement_permission_entry"]("me@example.com", auto, "why")
    assert any("GRANT SELECT ON SCHEMA `c`.`s`" in s for s in entry["statements"]), entry["statements"]
    assert not any("ON TABLE" in s for s in entry["statements"]), entry["statements"]
