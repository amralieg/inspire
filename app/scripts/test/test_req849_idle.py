import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from idle_session_guard import violations


def test_req849_idle_bad_is_flagged():
    assert violations('devwalk1 idle 52 min')


def test_req849_idle_good_passes():
    assert not violations('devwalk1 idle 52 min, closed and re-dispatched')
