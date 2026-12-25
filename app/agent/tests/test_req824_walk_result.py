import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
from walk_result_guard import violations


def test_req824_walk_result_bad_is_flagged():
    assert violations('REQ-791 pass')


def test_req824_walk_result_good_passes():
    assert not violations('REQ-791 pass (run 123456789012)')
