"""REQ-531 (High): population_summary reads the rank direction (lower is better), returns the structured compared fields and never quotes sigma of a rank."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit"))
from u14b_direction_aware_compared_test import (  # noqa: E402,F401
    test_a_lower_is_better_rank_2_of_6_reads_rank_2_above_normal_and_never_quotes_sigma,
    test_a_lower_is_better_rank_6_of_6_reads_below_normal,
    test_a_higher_is_better_score_keeps_its_sentence_and_gains_a_structured_compared,
    test_population_of_reads_a_rank_role_column_as_lower_is_better_and_a_score_as_higher,
)
from req531b_compare_reads_test import *  # noqa: E402,F401,F403
