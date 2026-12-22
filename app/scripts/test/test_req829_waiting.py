import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from waiting_on_guard import violations


def test_req829_waiting_bad_is_flagged():
    assert violations('wgen3 waiting on its build')


def test_req829_waiting_good_passes():
    assert not violations('wgen3 waiting on run 123456789012')
