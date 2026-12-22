"""REQ-186 (High): "Rebuild the MVP as is" must carry every element of the built page forward (v5 of N01-U01 lost 7 elements of v4).

Row-named proof: runs the real code path (implement_vibes_as_is_ask, the deterministic restore and the keep-the-rest verdict in
inspire_lib.py) through the tests of rc2_rebuild_as_is_test.py and the zero-result panel test of rc2_zero_alert_acceptance_test.py.
"""
from rc2_rebuild_as_is_test import (  # noqa: F401
    test_an_as_is_ask_splits_into_a_keep_ask_and_nothing_else_changes,
    test_only_a_bare_as_is_rebuild_is_read_as_keep_and_other_asks_stay_as_the_split_made_them,
)
from rc2_rebuild_as_is_test import *  # noqa: F401,F403  (every as-is restore test, so a dropped element fails here)


# Row-named must-fail / must-keep pair (c139g04): the deployed page after "Rebuild the MVP as is" when Genie drops 5 elements.
from rc2_rebuild_as_is_test import ASK, DROPPED, NAMED_PAGE, V3, _Runner, _ids, _page_inspire  # noqa: E402


def _deployed_after_as_is_rebuild(agent_ns, tmp_path):
    inst, context, deployed, deploy = _page_inspire(agent_ns, tmp_path, ask_text=ASK, splits={ASK: [dict(NAMED_PAGE)]})
    inst._implement_page_spec(context, _Runner([DROPPED]), "app", deploy)
    [page] = deployed
    return page


def test_req186_must_keep_every_v4_element_after_an_as_is_rebuild(agent_ns, tmp_path):
    page = _deployed_after_as_is_rebuild(agent_ns, tmp_path)
    assert (_ids(page["kpis"]), _ids(page["charts"]), _ids(page["filters"])) == (
        _ids(V3["kpis"]), _ids(V3["charts"]), _ids(V3["filters"])), page


def test_req186_must_fail_when_the_as_is_ask_is_not_read_as_keep(agent_ns, tmp_path, monkeypatch):
    # planted mutation: the as-is normalisation is a no-op, so nothing is put back and the dropped elements stay dropped
    monkeypatch.setitem(agent_ns, "implement_vibes_as_is_ask", lambda ask: ask)
    page = _deployed_after_as_is_rebuild(agent_ns, tmp_path)
    assert (_ids(page["kpis"]), _ids(page["charts"]), _ids(page["filters"])) != (
        _ids(V3["kpis"]), _ids(V3["charts"]), _ids(V3["filters"])), \
        "mutated code path still restored every element: the test cannot catch a dropped as-is restore"
