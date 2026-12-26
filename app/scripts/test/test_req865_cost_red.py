import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from cost_red_guard import violations


def test_req865_cost_red_bad_is_flagged():
    assert violations('16:00Z COST RED burn $22/h\n16:05Z create builder z')


def test_req865_cost_red_good_passes():
    assert not violations('16:00Z COST RED\n16:30Z burn under ceiling\ncreate builder z')
