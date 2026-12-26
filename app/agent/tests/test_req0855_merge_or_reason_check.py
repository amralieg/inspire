import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import merge_or_reason_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return merge_or_reason_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, [{'id': 'd', 'merged': False, 'reason': 'CI new 8'}]) == 1
    assert _run(tmp_path, [{'id': 'd', 'merged': False, 'reason': 'CI new 8', 'owner': 'docsfix', 'eta': '15:35Z'}, {'id': 'e', 'merged': True}]) == 0
