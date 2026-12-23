"""REQ-186 (High): "Rebuild the MVP as is" must carry every element of the built page forward (v5 of N01-U01 lost 7 elements of v4).

Row-named proof: runs the real code path (implement_vibes_as_is_ask, the deterministic restore and the keep-the-rest verdict in
inspire_lib.py) through the tests of rc2_rebuild_as_is_test.py and the zero-result panel tests of rc13_zero_state_test.py.
"""
from rc2_rebuild_as_is_test import (  # noqa: F401
    test_an_as_is_ask_splits_into_a_keep_ask_and_nothing_else_changes,
    test_only_a_bare_as_is_rebuild_is_read_as_keep_and_other_asks_stay_as_the_split_made_them,
)
from rc2_rebuild_as_is_test import *  # noqa: F401,F403  (every as-is restore test, so a dropped element fails here)
from rc13_zero_state_test import *  # noqa: F401,F403  (the zero-result panel: set when the rule finds nothing, refused when it still finds exceptions)
