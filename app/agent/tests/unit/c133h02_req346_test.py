"""REQ-346 (ALREADY-ON-DEV, c133h02): the repair guard compares only the structured grouping, scope and measure, so a method-only repair passes and a real
grouping, scope or measure change is still refused. Re-run under the row's own name; these are the tests that pin it."""
from rc2_choice_guard_test import (  # noqa: F401
    test_the_recorded_method_only_repair_passes_even_when_its_text_names_a_keyword,
    test_a_method_or_model_change_that_names_group_or_scope_in_its_text_still_passes,
    test_a_group_by_change_is_refused_and_names_the_grouping,
    test_a_scope_change_is_refused,
    test_a_measure_change_is_refused,
    test_a_method_plus_grouping_change_is_refused_and_names_the_grouping_not_the_method,
)
