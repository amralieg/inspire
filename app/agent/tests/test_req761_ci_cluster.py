import json
import pathlib

HERE = pathlib.Path(__file__).parent
CI = HERE.parents[2] / ".github" / "workflows" / "ci.yml"


def test_ci_cluster_spec_is_ephemeral_and_capped():
    spec = json.loads((HERE / "ci_cluster.json").read_text())
    cap = spec["cap"]
    assert spec["tasks"]
    total = 0
    for t in spec["tasks"]:
        assert "new_cluster" in t and "existing_cluster_id" not in t
        assert "existing_cluster_id" not in t["new_cluster"]
        mx = t["new_cluster"]["autoscale"]["max_workers"]
        assert mx <= cap
        total += mx
    assert total <= cap
    assert "ci_cluster.json" in CI.read_text()
