from v141_app_shell_test import shell  # noqa: F401

TABLE = "c.s.t1"
WHO = "app-sp"


def _rows(*held):
    return [{"level": level, "privilege": privilege, "principal": WHO, "mine": "false"} for level, privilege in held] + [
        {"level": "table", "privilege": "OWNER", "principal": "owner@example.com", "mine": "false"}]


def _missing():
    return [{"table": TABLE, "reason": "no read access"}]


def test_d_sl_9a_the_entry_lists_only_the_grants_the_identity_lacks(agent_ns):
    held = _rows(("catalog", "USE CATALOG"), ("schema", "USE SCHEMA"), ("table", "SELECT"))
    entry = agent_ns["implement_missing_tables_permission"](_missing(), WHO, lambda t: held)
    assert entry is None


def test_d_sl_9a_a_partial_hold_names_only_the_rest(agent_ns):
    held = _rows(("catalog", "USE CATALOG"))
    entry = agent_ns["implement_missing_tables_permission"](_missing(), WHO, lambda t: held)
    text = " ".join(entry["statements"])
    assert "USE CATALOG" not in text and "USE SCHEMA" in text, entry["statements"]


def test_d_sl_9a_a_failed_access_check_lists_the_full_set(agent_ns):
    entry = agent_ns["implement_missing_tables_permission"](_missing(), WHO, lambda t: None)
    text = " ".join(entry["statements"])
    assert "USE CATALOG" in text and "USE SCHEMA" in text and "SELECT" in text, entry["statements"]
