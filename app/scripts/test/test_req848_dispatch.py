import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dispatch_deadline_guard import violations


def test_req848_dispatch_bad_is_flagged():
    assert violations('dispatch list\n- fix devwalk')


def test_req848_dispatch_good_passes():
    assert not violations('dispatch list\n- fix devwalk by 14:45Z')
