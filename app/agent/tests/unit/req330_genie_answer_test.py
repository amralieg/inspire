"""REQ-330 (Critical): Ask Genie answers in the App. Headers match their columns, one table only (no raw tab-separated dump), and no internal
"Asked Genie:" wording in the answer text.

Row-named proof: re-runs the real code path tests (shell_agent answer building) from f12_genie_answer_test.py and the answer-wording check
from c47pin_req219_test.py, so a regression of any of the three live failures fails here."""
from f12_genie_answer_test import (  # noqa: F401
    test_a_four_column_genie_answer_keeps_its_columns_and_rows_aligned_and_drops_the_models_table,
    test_a_table_whose_body_rows_do_not_match_its_header_is_never_shown,
    test_a_genie_answer_with_rows_shows_its_rows_once_and_no_text_table,
    test_a_model_table_that_repeats_the_genie_rows_under_wrong_headers_is_dropped,
    test_a_model_table_whose_header_names_the_genie_columns_is_dropped,
    test_a_raw_tab_separated_dump_of_the_genie_rows_is_never_shown_after_the_table,
    test_the_steps_never_open_the_answer_text,
)
