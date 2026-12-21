"""REQ-224: Genie and the Work page count the same open records. Ask Genie "how many duplicate customer records" must give the number the Work
list shows as open (a snoozed row is named apart, never counted as open), so the two figures cannot differ by the snoozed rows."""
from p82_open_count_test import (  # noqa: F401  (re-run under the row's own name; these are the tests that pin the one open scope)
    test_the_open_count_is_the_work_list_open_rows_when_a_snoozed_row_is_in_the_scope,
    test_a_snoozed_row_waits_for_its_date_and_is_named_apart_in_the_scope_line,
    test_the_genie_scope_fact_counts_only_the_open_work_scope,
    test_the_genie_open_statuses_are_the_app_open_statuses,
)
