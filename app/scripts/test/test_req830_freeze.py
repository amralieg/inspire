import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from freeze_guard import violations


def test_req830_freeze_bad_is_flagged():
    assert violations('04:25Z BUDGET FREEZE\n04:30Z create builder x\nbeat ok')


def test_req830_freeze_good_passes():
    assert not violations('04:25Z BUDGET FREEZE\nbeat "freeze": true family $5/h\n05:00Z UNFREEZE\ncreate builder y')
