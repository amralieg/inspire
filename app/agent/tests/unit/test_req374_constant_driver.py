"""REQ-374: a driver that varies across the table but holds one value inside every group (one price per product) is not a lever Discover
proposes; the check is generic over the driver column and the group column."""
from v200_kinds_signal_test import IMPACT, ORDERS, answer, deep_inspire, uc
from v154_req357_value_facts_test import GROUPS_SCOPED, PRICE_CHECK

REGRESSION = lambda: uc("N02-U01", "Regression Analysis", elite_assessment={"runtime_assumptions": [PRICE_CHECK]})
# Several distinct prices in the whole table (the global check passes), none of them inside any one store.
DRIVER_KEY = "COUNT(DISTINCT `price`)"


def _rows(varying):
    return {"AS reportable_groups": GROUPS_SCOPED, "AS varying_groups": {"k": varying}, DRIVER_KEY: {"k": 6}}


def test_discover_drops_a_driver_that_is_constant_inside_every_group(agent_ns):
    rows = {"AS reportable_groups": GROUPS_SCOPED, "varying_groups": {"k": 0}, DRIVER_KEY: {"k": 6}}
    # the grouped statement also contains the DISTINCT count text, so it is matched first
    rows = {"varying_groups": {"k": 0}, **rows}
    inst, _agent, _spark = deep_inspire(agent_ns, [{"results": [answer("N02-U01", IMPACT)]}], rows)
    kept, dropped = inst._check_data_signal([REGRESSION()], [])
    assert kept == [] and [u["No"] for u in dropped] == ["N02-U01"]
    assert dropped[0]["selection_drop_reason"] == ("the data shows no signal: price holds one value inside every store in main.s.orders, "
                                                   "so its effect within a store cannot be measured"), dropped[0]["selection_drop_reason"]


def test_discover_keeps_a_driver_that_varies_inside_some_group(agent_ns):
    rows = {"varying_groups": {"k": 3}, "AS reportable_groups": GROUPS_SCOPED, DRIVER_KEY: {"k": 6}}
    inst, _agent, _spark = deep_inspire(agent_ns, [{"results": [answer("N02-U01", IMPACT)]}], rows)
    kept, dropped = inst._check_data_signal([REGRESSION()], [])
    assert [u["No"] for u in kept] == ["N02-U01"] and dropped == []
