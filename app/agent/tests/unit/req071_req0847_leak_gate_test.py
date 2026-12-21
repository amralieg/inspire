"""REQ-071, REQ-0847: the CI leak gate passes a clean push and fails one that adds a leak line or a new commit-message hit.
Reuses the fake scanner of leak_scan_ci_test (its output follows the real report)."""
from leak_scan_ci_test import verdict


def test_clean_push_passes(tmp_path, monkeypatch):
    assert verdict(tmp_path, monkeypatch, "prev") is True


def test_a_planted_added_line_fails_the_gate(tmp_path, monkeypatch):
    assert verdict(tmp_path, monkeypatch, "prev", ADDED=1) is False


def test_a_planted_new_message_hit_fails_the_gate(tmp_path, monkeypatch):
    assert verdict(tmp_path, monkeypatch, "prev", NEW_MSGS=2) is False
