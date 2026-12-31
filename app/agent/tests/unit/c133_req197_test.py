"""REQ-197: a rebuild that does not publish leaves the published App working. Row-named proof that runs the real code path
(create_scope_views then _implement_restore_live_views) with the shared fakes of rc2_fix_failed_rebuild_test; the fix is on dev (e80ada8d6)."""
from rc2_fix_failed_rebuild_test import (AMR, LIVE_V6, LIVE_V6_REPLACE, VIEW, FakeSpark, _context, _index, _obj, _scopes)


def test_req197_a_failed_rebuild_restores_the_live_view_and_regrants_the_app_audience(agent_ns):
    spark = FakeSpark({VIEW: LIVE_V6})
    obj = _obj(agent_ns, spark)
    context = _context(live_views={})
    agent_ns["create_scope_views"](spark, _scopes(), live=context["live_views"])
    assert spark.live[VIEW] != LIVE_V6, "the failed attempt left the candidate definition under the live App"

    assert obj._implement_restore_live_views(context, "app") == []

    assert spark.live[VIEW] == LIVE_V6_REPLACE, "the App reads its v6 definition again, not the failed candidate"
    restore = _index(spark.statements, lambda s: s == LIVE_V6_REPLACE)
    grants = _index(spark.statements, lambda s: s.startswith("GRANT SELECT ON TABLE") and f"TO `{AMR}`" in s)
    assert restore and grants and grants[-1] > restore[-1], "the audience is granted the view again after it is put back (no waiting-for-access)"
