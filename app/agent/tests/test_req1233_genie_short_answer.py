"""REQ-1233 (High): regression of REQ-028, the Genie panel first answer must be very short (a line, not a table of rows).
Row-named proof: runs the shared answer-shaping step (fix b6f7e02ff)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit"))
from v294_genie_short_answer_test import (  # noqa: E402,F401
    test_a_chat_answer_with_bullets_beside_a_table_is_shaped_to_the_lead_and_one_scope_line,
    test_a_genie_agent_answer_that_lists_three_rows_shows_them_once_as_the_rows_table_on_the_genie_path_too,
    test_req1233_a_list_question_still_gets_its_table,
    test_req1233_a_which_is_first_question_gets_a_line_not_a_table_of_five_rows,
    test_the_chat_answer_and_the_genie_answer_share_one_shaping_step,
)
