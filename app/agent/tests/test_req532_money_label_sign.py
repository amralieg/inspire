"""REQ-532 (High): a money label follows the sign: a gain is never 'could save', a loss is a loss, a page-declared direction wins."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit"))
from u14b_direction_aware_compared_test import (  # noqa: E402,F401
    test_a_positive_variance_is_a_gain_a_negative_one_a_loss_and_only_a_saving_could_be_saved,
    test_a_run_on_a_gains_money_rule_does_not_say_it_could_save_the_amount,
    test_a_direction_the_page_declares_wins_over_the_column_format,
)
