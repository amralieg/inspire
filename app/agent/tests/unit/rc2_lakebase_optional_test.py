DENIED = "permission denied for database databricks_postgres"
BUILDER = "builder@example.com"


def test_the_lakebase_fallback_grant_is_marked_optional_so_the_build_page_does_not_gate_on_it(agent_ns):
    # REQ-216: the App falls back to Delta with a warning when Lakebase is refused, so its grant entry is optional.
    entry = agent_ns["implement_lakebase_permission_entry"](RuntimeError(DENIED), BUILDER)
    assert entry is not None and entry["statements"], entry
    assert entry.get("optional") is True, entry


def test_a_plain_permission_entry_is_not_optional(agent_ns):
    # The optional flag is set only on the Lakebase fallback entry, never on a grant the person must act on.
    entry = agent_ns["implement_permission_entry"]("app-sp", ["GRANT SELECT ON TABLE a.b.c TO `app-sp`"], "why")
    assert not entry.get("optional")


def test_the_optional_entry_keeps_the_exact_grant_and_the_copy_text(agent_ns):
    entry = agent_ns["implement_lakebase_permission_entry"](RuntimeError(DENIED), BUILDER)
    assert entry["statements"] == [f'GRANT CREATE ON DATABASE databricks_postgres TO "{BUILDER}"']
    assert entry["why"].startswith("Optional: pages load faster with Lakebase. Until then the App reads Delta tables:")
    assert "needs this grant first" not in entry["why"]


def test_the_apps_own_lakebase_read_grant_is_optional_too(agent_ns):
    # REQ-216: the fallback to Delta after a refused App grant raised a required entry, so a rebuild opened a gating dialog.
    entry = agent_ns["implement_lakebase_app_grant_entry"]("app-sp", 'GRANT USAGE ON SCHEMA x TO "app-sp"')
    assert entry["optional"] is True and entry["statements"], entry
    assert "needs this access" not in entry["why"]


def test_no_lakebase_permission_entry_is_built_without_the_optional_flag():
    # Every site that builds a Permission Required entry about Lakebase goes through an optional-flag helper.
    import pathlib, re
    src = (pathlib.Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py").read_text()
    for m in re.finditer(r"implement_permission_entry\([^\n]*\n?[^\n]*Lakebase", src):
        assert "optional" in src[m.start() - 200:m.end() + 300], src[m.start():m.end()]
