import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_failing_walk_with_a_fix_builder_and_a_tagged_opus_one_passes():
    results = [{"id": "REQ-608", "verdict": "fail", "fix": {"model": "sonnet"}},
               {"id": "REQ-793", "verdict": "fail", "fix": {"model": "opus", "tag": "OPUS: hard 504 twice"}}, {"id": "REQ-1", "verdict": "pass"}]
    assert g.failing_walk_violations(results) == []


def test_a_failing_walk_with_no_fix_and_an_untagged_opus_fix_are_flagged():
    results = [{"id": "REQ-017", "verdict": "partial"}, {"id": "REQ-793", "verdict": "fail", "fix": {"model": "opus"}}]
    assert g.failing_walk_violations(results) == ["REQ-017: partial with no fix builder dispatched", "REQ-793: Opus fix builder without an OPUS tag"]
