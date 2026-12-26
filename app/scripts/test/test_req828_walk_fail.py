import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_fail_dispatch_guard import violations


def test_req828_walk_fail_bad_is_flagged():
    assert violations('REQ-793 still 504')


def test_req828_walk_fail_good_passes():
    assert not violations('REQ-793 still 504; fix793 dispatched')
