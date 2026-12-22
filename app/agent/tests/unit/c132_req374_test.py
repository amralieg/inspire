from v154_req357_value_facts_test import (  # noqa: F401
    test_the_training_read_check_fires_for_a_fitted_model_on_a_first_run_and_not_otherwise as test_req374_training_read_check_fires_for_a_fitted_model,
    test_the_notebook_that_fits_a_model_on_the_first_run_read_is_rejected_and_one_with_a_training_read_passes as test_req374_fitting_notebook_without_a_training_read_is_rejected,
    test_discover_drops_the_price_response_shape_when_its_named_driver_has_one_price_in_the_data as test_req374_one_price_per_product_drops_the_price_response_use_case,
    test_discover_keeps_the_price_response_shape_when_the_named_driver_varies as test_req374_a_varying_price_keeps_the_price_response_use_case,
    test_discover_drops_a_use_case_whose_named_measure_holds_one_value_in_the_data as test_req374_a_one_value_measure_drops_the_use_case,
)


from v154_req357_value_facts_test import GROUPS_SCOPED, _shape_uc, answer, deep_inspire  # noqa: E402


def _within_group_case(agent_ns, varying):
    shape = answer("N02-U01", {"group": "store", "time": "event_time", "measure": "price"})
    rows = {"AS reportable_groups": GROUPS_SCOPED, "AS varying": {"g": 5, "varying": varying}, "COUNT(DISTINCT `price`)": {"k": 5}}
    inst, _agent, _spark = deep_inspire(agent_ns, [{"results": [shape]}], rows)
    return inst._check_data_signal([_shape_uc()], [])


def test_req374_a_price_that_is_constant_inside_every_group_drops_the_use_case(agent_ns):
    kept, dropped = _within_group_case(agent_ns, 0)
    assert kept == [] and [u["No"] for u in dropped] == ["N02-U01"]
    assert "holds one value inside every one of the 5 groups of store" in dropped[0]["selection_drop_reason"]


def test_req374_a_price_that_varies_in_some_group_keeps_the_use_case(agent_ns):
    kept, dropped = _within_group_case(agent_ns, 2)
    assert [u["No"] for u in kept] == ["N02-U01"] and dropped == []
