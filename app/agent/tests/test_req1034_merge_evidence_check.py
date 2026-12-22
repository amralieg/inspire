import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import merge_evidence_check  # noqa: E402

M = [{"branch": "a", "sha": "s1", "at": "18:20"}, {"branch": "b", "sha": "s2", "at": "18:40"}, {"branch": "c", "sha": "s3", "at": "18:10"}]


def test_missing_late_or_unpushed_merge_flagged_and_good_kept():
    assert merge_evidence_check.unproven(M, {"s1", "s2"}, "18:30") == ["b: merged after 18:30", "c: sha s3 not on the remote"]
    assert merge_evidence_check.missing_branches(["a", "d"], M) == ["d: not merged"]
    assert merge_evidence_check.unproven(M[:1], {"s1"}, "18:30") == []
