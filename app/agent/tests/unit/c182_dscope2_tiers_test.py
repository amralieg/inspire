import p49_work_scope_test as base

shell_sql = base.shell_sql


def test_open_work_scope_names_no_tier_so_every_tier_of_an_ok_row_stays_open():
    params = shell_sql._Params()
    today = params.add(base.TODAY, "DATE")
    where = " AND ".join(shell_sql.window_conditions({"window": "all"}, params, True, today, "c", True))
    assert "tier" not in where.lower(), where
    assert "_inspire_ok" in where, where


def test_ok_rows_of_every_flagged_tier_are_all_open_and_unchecked_rows_of_any_tier_are_not():
    tiers = list(base.shell_facts.FLAGGED_TIERS)
    assert len(tiers) >= 2, tiers
    rows = [(f"ok_{t}", "New", False, "ok") for t in tiers] + [(f"unchecked_{t}", "New", False, "no candidate pair") for t in tiers]
    original = list(base.ROWS)
    base.ROWS[:] = rows
    try:
        keys = base._open_keys(base._db())
    finally:
        base.ROWS[:] = original
    assert keys == sorted(f"ok_{t}" for t in tiers), keys
