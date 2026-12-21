"""REQ-1482 (High): a generated cell that rejects the App's chosen grouping is refused before any run; a cell that only reads it is kept."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit"))
from g1469d_generated_run_failures_test import (  # noqa: E402,F401
    GROUP_FINE, GROUP_REJECT, GROUP_REJECT_ROWS,
    test_a_cell_that_rejects_the_chosen_grouping_is_refused,
    test_a_cell_that_only_reads_the_grouping_is_kept,
)
