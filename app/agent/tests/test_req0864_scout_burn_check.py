import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import scout_burn_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return scout_burn_check.main([str(p)])


def test_inline_batch_over_ceiling_flagged_and_scouted_or_under_cap_kept(tmp_path):
    over = {"burn_per_hour": 22, "batches": [{"id": "b1", "lookups": 4, "via": "inline"}, {"id": "b2", "lookups": 5, "via": "scout"}, {"id": "b3", "lookups": 1, "via": "inline"}]}
    assert _run(tmp_path, over) == 1
    assert scout_burn_check.check(over) == ["b1: 4 lookups ran inline while burn is over the ceiling"]
    assert _run(tmp_path, dict(over, burn_per_hour=10)) == 0
