import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import opus_task_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return opus_task_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, [{'id': 'c', 'model': 'opus', 'task_tag': 'design'}]) == 1
    assert _run(tmp, [{'id': 'c', 'model': 'opus', 'task_tag': 'gate-failed-twice'}, {'id': 'd', 'model': 'sonnet'}]) == 0
