import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from issue_class_guard import violations


def test_req858_issue_class_bad_is_flagged():
    assert violations('a\tissue\tHigh')


def test_req858_issue_class_good_passes():
    assert not violations('a\tIssue\tHigh')
