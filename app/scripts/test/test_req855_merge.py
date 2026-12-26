import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from merge_or_reason_guard import violations


def test_req855_merge_bad_is_flagged():
    assert violations('14:58Z cannot merge docsinfo')


def test_req855_merge_good_passes():
    assert not violations('14:58Z cannot merge docsinfo: CI new 8, ETA 15:35Z')
