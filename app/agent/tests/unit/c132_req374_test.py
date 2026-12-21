# REQ-374: Discover drops a use case whose named measure or price driver holds one value in the scoped data, and the build-time training-read
# check fires for a notebook that fits a model. The proofs are the v154 tests of the one implementation, collected here under the row's name.
# NOT covered (named in the ledger as a follow-up): the App message that names the data fact when it is the reason.
from v154_req357_value_facts_test import (  # noqa: F401
    test_the_training_read_check_fires_for_a_fitted_model_on_a_first_run_and_not_otherwise as test_req374_training_read_check_fires_for_a_fitted_model,
    test_the_notebook_that_fits_a_model_on_the_first_run_read_is_rejected_and_one_with_a_training_read_passes as test_req374_fitting_notebook_without_a_training_read_is_rejected,
    test_discover_drops_the_price_response_shape_when_its_named_driver_has_one_price_in_the_data as test_req374_one_price_per_product_drops_the_price_response_use_case,
    test_discover_keeps_the_price_response_shape_when_the_named_driver_varies as test_req374_a_varying_price_keeps_the_price_response_use_case,
    test_discover_drops_a_use_case_whose_named_measure_holds_one_value_in_the_data as test_req374_a_one_value_measure_drops_the_use_case,
)
