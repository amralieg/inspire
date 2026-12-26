import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from scout_guard import violations


def test_req864_scout_bad_is_flagged():
    assert violations('lookup a\nlookup b\nlookup c')


def test_req864_scout_good_passes():
    assert not violations('lookup a via scout\nlookup b via scout\nlookup c via scout')
