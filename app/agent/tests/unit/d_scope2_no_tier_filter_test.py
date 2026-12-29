# D-SCOPE2: open work has no tier filter; every current, unheld, ok, open row is Open whatever its tier
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import p66_one_scope_test as P  # noqa: E402

shell_sql = P.shell_sql
TIERS = ["Critical", "High", "Medium", "Low", "Monitor", None]
NAMES = P.NAMES | {"priority_tier"}


def _db():
    db = P.sqlite3.connect(":memory:")
    db.create_aggregate("COUNT_IF", 1, P.CountIf)
    db.execute("CREATE TABLE src (record_key, action_status, held_back, data_quality_flag, is_current, change_source, priority_tier)")
    rows = [(f"t{i}", "New", False, "ok", True, "run", t) for i, t in enumerate(TIERS)]
    rows += [("held_monitor", "New", True, "ok", True, "run", "Monitor"), ("unchecked_critical", "New", False, "no candidate pair", True, "run", "Critical")]
    db.executemany("INSERT INTO src VALUES (?, ?, ?, ?, ?, ?, ?)", rows)
    return db


def _open_where():
    params = shell_sql._Params()
    today = params.add(P.TODAY, "DATE")
    return " AND ".join(shell_sql.window_conditions({"window": "all"}, params, True, today, "c", True))


def _scope_sql():
    return shell_sql.scope_counts_query(P.PAGE, NAMES, P.TODAY)[0]


def test_every_tier_including_monitor_and_no_tier_is_open_work():
    db = _db()
    keys = P._open_keys(db)
    assert keys == sorted(f"t{i}" for i in range(len(TIERS)))
    sql, items = shell_sql.scope_counts_query(P.PAGE, NAMES, P.TODAY)
    sql = sql.replace("`cat`.`sch`.`results`", "src").replace("cat.sch.results", "src").replace("AS STRING)", "AS TEXT)").replace(" LIMIT 1", "")
    cur = db.execute(sql, {p["name"]: p["value"] for p in items})
    row = dict(zip([c[0] for c in cur.description], cur.fetchone()))
    assert row["open_"] == len(TIERS) and row["unchecked"] == 1 and row["held_"] == 1


def test_the_open_list_conditions_and_the_scope_count_sql_name_no_tier():
    for text in (_open_where(), _scope_sql()):
        assert "tier" not in text.lower() and "priority" not in text.lower()
