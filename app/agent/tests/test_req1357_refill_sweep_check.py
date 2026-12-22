import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import refill_sweep_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return refill_sweep_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'at': '23:58Z', 'live': 12, 'target': 14, 'dispatched': False}) == 1
    assert _run(tmp_path, {'at': '23:58Z', 'live': 14, 'target': 14, 'dispatched': False}) == 0
