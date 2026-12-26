import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from live_run_guard import violations


def test_req822_live_run_bad_is_flagged():
    assert violations('wgen3 running\nwadp3 seed done')


def test_req822_live_run_good_passes():
    assert not violations('wgen3 run 123456789012 running\nwadp3 closed')
