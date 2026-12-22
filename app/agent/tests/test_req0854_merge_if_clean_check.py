import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import merge_if_clean_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return merge_if_clean_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, [{'id': 'm', 'new_failures': 0, 'merged': False}]) == 1
    assert _run(tmp, [{'id': 'm', 'new_failures': 0, 'merged': True}, {'id': 'n', 'new_failures': 4, 'merged': True, 'explained': 'on dev already'}]) == 0
