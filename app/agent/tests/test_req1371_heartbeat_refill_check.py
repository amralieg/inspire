import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import heartbeat_refill_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return heartbeat_refill_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'live_builders': ['a', 'b'], 'finished': ['b'], 'status_checked': False, 'target': 14, 'refilled': False}) == 1
    assert _run(tmp_path, {'live_builders': ['a'], 'finished': ['b'], 'status_checked': True, 'target': 1, 'refilled': False}) == 0
