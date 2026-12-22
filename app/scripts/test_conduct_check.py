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


def test_opus_without_gate_failed_twice_tag_flagged_req0868():
    events = [
        {"kind": "session_create", "id": "a", "model": "claude-opus-5-5", "tag": ""},
        {"kind": "session_create", "id": "b", "model": "claude-opus-5-5", "tag": "OPUS: gate-failed-twice run-9"},
        {"kind": "session_create", "id": "c", "model": "claude-sonnet-5-5", "tag": ""},
    ]
    assert cc.untagged_opus(events) == ["a"]
