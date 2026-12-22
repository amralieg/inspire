import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import handoff_go_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return handoff_go_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'id': 'c91', 'received': True, 'received_at': '00:20Z'}) == 1
    assert _run(tmp_path, {'id': 'c91', 'received': True, 'received_at': '00:20Z', 'go_sent_at': '00:23Z'}) == 0
