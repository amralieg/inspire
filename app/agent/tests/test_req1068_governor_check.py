import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


ROWS = [{"id": "F1", "kind": "feature"}, {"id": "I1", "kind": "issue", "severity": "High"}, {"id": "I2", "kind": "issue", "severity": "Medium"}]


def test_twelve_builders_on_features_and_high_issues_pass():
    bs = [{"id": f"b{i}", "row": "F1" if i % 2 else "I1"} for i in range(12)]
    assert g.builder_lane_violations(bs, ROWS) == []


def test_a_builder_on_a_medium_issue_or_no_row_and_a_short_pool_are_each_named():
    bs = [{"id": "b1", "row": "I2"}, {"id": "b2", "row": "zz"}, {"id": "b3", "row": "F1"}]
    out = g.builder_lane_violations(bs, ROWS)
    assert out[0] == "only 3 builders, need 12" and out[1].startswith("b1:") and out[2] == "b2: no ledger row" and len(out) == 3
