import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ci_compare_guard import violations


def test_req863_ci_compare_bad_is_flagged():
    assert violations('CI run compared with baseline')


def test_req863_ci_compare_good_passes():
    assert not violations('CI 703fe10e8 compared with 0cf32b90e, new failures 4')
