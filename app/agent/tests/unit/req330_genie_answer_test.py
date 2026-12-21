"""REQ-330 (ALREADY-ON-DEV e885ca4e7): Ask Genie answer has headers matching values, one table, no relay wording."""
from f12_genie_answer_test import (  # noqa: F401
    test_a_four_column_genie_answer_keeps_its_columns_and_rows_aligned_and_drops_the_models_table,
    test_a_table_whose_body_rows_do_not_match_its_header_is_never_shown,
    test_a_genie_answer_with_rows_shows_its_rows_once_and_no_text_table,
    test_the_steps_never_open_the_answer_text,
    test_a_raw_tab_separated_dump_of_the_genie_rows_is_never_shown_after_the_table,
)
