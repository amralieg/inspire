import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import conduct_check as cc


def test_lookup_batch_without_scout_flagged_req0867():
    events = [
        {"kind": "lookup_batch", "id": "a", "calls": 4, "agent": "inline"},
        {"kind": "lookup_batch", "id": "b", "calls": 4, "agent": "scout"},
        {"kind": "lookup_batch", "id": "c", "calls": 1, "agent": "inline"},
    ]
    assert cc.unscouted_batches(events) == ["a"]
