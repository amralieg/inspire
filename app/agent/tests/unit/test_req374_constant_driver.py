"""REQ-374: a driver that varies across the table but holds one value inside every group (one price per product) is not a lever Discover
proposes; the check is generic over the driver column and the group column."""
from v200_kinds_signal_test import IMPACT, ORDERS, answer, deep_inspire, uc
from v154_req357_value_facts_test import GROUPS_SCOPED, PRICE_CHECK

REGRESSION = lambda: uc("N02-U01", "Regression Analysis", elite_assessment={"runtime_assumptions": [PRICE_CHECK]})
# Several distinct prices in the whole table (the global check passes), none of them inside any one store.
DRIVER_KEY = "COUNT(DISTINCT `price`)"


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


# --- build time: the App names the data cause, and the training-read check fires for a notebook that fits a model --------------------
import pytest
from v206_data_minimum_test import KEY, builder

ROW_SCOPE_TEXT = "Too few groups hold at least the minimum rows per group (1); at least 2 are needed for a comparison."


def _failed_record():
    return {"status": "failed", "check": "groups", "family": "F", "reason": ROW_SCOPE_TEXT, "table": "main.s.orders",
            "columns": {"group": "store"}, "measures": {"reportable_groups": 1}}


def _refused(agent_ns, varying, adapt=False):
    rows = {"varying_groups": {"k": varying}, DRIVER_KEY: {"k": 6}}
    build, _agent, _spark = builder(agent_ns, "Deep", responder=lambda s: [[r for m, r in rows.items() if m in s][0]])
    build._implement_signal_record = lambda key, spec, use_case: _failed_record()
    use_case = REGRESSION()
    use_case["_implement_data"] = {}
    with pytest.raises(agent_ns["ImplementBlocked"]) as raised:
        build._implement_data_minimum(KEY, {}, use_case, {}, adapt=adapt)
    return str(raised.value)


def test_build_names_the_driver_with_no_variation_inside_groups_instead_of_the_row_scope(agent_ns):
    text = _refused(agent_ns, 0)
    assert "price holds one value inside every store in main.s.orders" in text, text
    assert "Too few groups" not in text, text


def test_build_repairs_a_use_case_the_user_asked_for_and_names_the_driver_cause(agent_ns):
    # user input wins: a constant driver inside every group does not refuse a use case the user asked for; the repair names the data cause
    rows = {"varying_groups": {"k": 0}, DRIVER_KEY: {"k": 6}}
    build, _agent, _spark = builder(agent_ns, "Deep", responder=lambda s: [[r for m, r in rows.items() if m in s][0]])
    build._implement_signal_record = lambda key, spec, use_case: _failed_record()
    use_case, status = dict(REGRESSION(), user_request="R1", _implement_data={}), {}
    build._implement_data_minimum(KEY, {}, use_case, status, adapt=True)
    assert status["data"]["state"] == "short" and "price holds one value inside every store in main.s.orders" in status["data"]["data_minimum"]
    assert "Too few groups" not in status["data"]["data_minimum"] and use_case["_implement_measured_short"]["repaired"] == {"reportable_groups": 1}


def test_build_keeps_the_row_scope_message_when_the_driver_varies_inside_a_group(agent_ns):
    text = _refused(agent_ns, 3, adapt=False)
    assert ROW_SCOPE_TEXT in text and "holds one value" not in text, text


def test_the_training_read_check_fires_when_the_notebook_fits_a_model_whatever_the_technique(agent_ns):
    fit = [("cell", "frame = inspire_read_source('main.s.orders')\nmodel = LinearRegression().fit(x, y)\n")]
    plain = [("cell", "frame = inspire_read_source('main.s.orders')\nmean = frame.count()\n")]
    trained = [("cell", "frame = inspire_read_source('main.s.orders', purpose='training')\nmodel = LinearRegression().fit(x, y)\n")]
    problems = agent_ns["implement_training_read_problems"]
    assert problems(fit, required=False, if_fits=True), "a notebook that fits a model reads training rows"
    assert problems(plain, required=False, if_fits=True) == []
    assert problems(trained, required=False, if_fits=True) == []
    assert problems(fit, required=False) == [], "without the first-run condition the check stays off"


# --- review of part 1: the lever check's own role, between-group comparisons, and a user-requested use case -----------------------------
LEVER_ROLES = {"lever": "price", "outcome": "units", "group": "store"}
LEVER_MOVES = {"n": 1000, "lever_values": 40, "pooled": -0.5, "within": -0.4}


def _lever_rows(varying):
    return {"AS pooled": LEVER_MOVES, "varying_groups": {"k": varying}, DRIVER_KEY: {"k": 6}}


def test_discover_drops_a_lever_check_driver_that_is_constant_inside_every_group(agent_ns):
    # kind H stores its driver under the role `lever` (singular), with no runtime assumption naming it
    inst, _agent, _spark = deep_inspire(agent_ns, [{"results": [answer("N01-U01", LEVER_ROLES)]}], _lever_rows(0))
    kept, dropped = inst._check_data_signal([uc("N01-U01", "Simulation", "inventory_replenishment")], [])
    assert kept == [] and [u["No"] for u in dropped] == ["N01-U01"]
    assert "price holds one value inside every store in main.s.orders" in dropped[0]["selection_drop_reason"]


def test_discover_keeps_a_lever_check_driver_that_varies_inside_a_group(agent_ns):
    inst, _agent, _spark = deep_inspire(agent_ns, [{"results": [answer("N01-U01", LEVER_ROLES)]}], _lever_rows(3))
    kept, dropped = inst._check_data_signal([uc("N01-U01", "Simulation", "inventory_replenishment")], [])
    assert [u["No"] for u in kept] == ["N01-U01"] and dropped == []


def test_discover_keeps_a_between_group_comparison_whose_attribute_is_constant_inside_each_group(agent_ns):
    # "compare outcomes across store sizes": the attribute is one value per store by design, and nothing is fitted inside a store
    rows = {"AS reportable_groups": GROUPS_SCOPED, "varying_groups": {"k": 0}, DRIVER_KEY: {"k": 6}}
    comparison = uc("N03-U01", "Data Agent", elite_assessment={"runtime_assumptions": [PRICE_CHECK]})
    inst, _agent, _spark = deep_inspire(agent_ns, [{"results": [answer("N03-U01", IMPACT)]}], rows)
    kept, dropped = inst._check_data_signal([comparison], [])
    assert [u["No"] for u in kept] == ["N03-U01"] and dropped == []


def test_a_use_case_the_user_asked_for_stays_when_its_driver_is_constant_inside_every_group(agent_ns):
    asked = uc("N01-U01", "Simulation", "inventory_replenishment", user_request="R1")
    inst, _agent, _spark = deep_inspire(agent_ns, [{"results": [answer("N01-U01", LEVER_ROLES)]}], _lever_rows(0),
                                        parsed_generation_instructions={"use_case_requests": [
                                            {"id": "R1", "ask": "a price scenario model", "minimum": 1}]})
    kept, dropped = inst._check_data_signal([asked], [])
    assert [u["No"] for u in kept] == ["N01-U01"] and dropped == [], "user input wins: the use case ships, flagged by its data signal"
    assert "price holds one value inside every store" in asked["data_signal"]["reason"]


# --- the notebook's own readiness print names the data cause too -----------------------------------------------------------------------
def test_the_notebook_readiness_text_names_a_constant_driver_for_a_fitted_use_case(agent_ns):
    from v130_genie_widgets_test import make_uc
    from v120_genie_support import build_inspire
    inst = build_inspire(agent_ns, inspire_database="cat._inspire")
    assessment = {"runtime_assumptions": [dict(PRICE_CHECK, table="main.s.orders", column="price")]}
    fitted = make_uc(**{"Analytics Technique": "Regression Analysis", "elite_assessment": assessment})
    text = inst._genie_threshold_text(inst._genie_notebook_spec(fitted), fitted)
    assert "`price` in `main.s.orders` holds one value inside every group" in text, text
    comparison = make_uc(**{"Analytics Technique": "Data Agent", "elite_assessment": assessment})
    assert "holds one value inside every group" not in inst._genie_threshold_text(inst._genie_notebook_spec(comparison), comparison)


def test_the_notebook_driver_stop_message_is_read_as_a_data_shortfall_and_repaired(agent_ns):
    # N1: the stop text the notebook prints names the driver cause AND keeps the row-scope sentence, so the run-time repair and the Not-reliable fallback stay
    from v130_genie_widgets_test import make_uc
    from v120_genie_support import build_inspire
    from v211_discovery_modes_test import _spec
    inst = build_inspire(agent_ns, inspire_database="cat._inspire")
    assessment = {"runtime_assumptions": [dict(PRICE_CHECK, table="main.s.orders", column="price")]}
    fitted = make_uc(**{"Analytics Technique": "Regression Analysis", "elite_assessment": assessment})
    rule = inst._genie_threshold_text(inst._genie_notebook_spec(fitted), fitted)
    line = [part for part in rule.split("\n") if "holds one value inside every group" in part][0]
    assert "instead of the row-scope message" not in line and "row-scope message unchanged" in line, line
    cause = "`price` in `main.s.orders` holds one value inside every group, so its effect within a group cannot be measured."
    stop = f"{cause} {ROW_SCOPE_TEXT}"
    assert agent_ns["implement_readiness_shortfall"](stop, "F").get("observed") == "1"
    repair = inst._implement_stop_repair("N02-U01", {}, _spec(agent_ns), {"family": "F"}, stop, None, {}, agent_ns["IMPLEMENT_DATA_REPAIR_BEFORE"])
    assert repair.get("kind") == "data", repair
