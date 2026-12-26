import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import queued_run_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return queued_run_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, [{'id': 'a', 'state': 'ended', 'run': 'r1'}, {'id': 'b', 'state': 'queued'}]) == 1
    assert _run(tmp_path, [{'id': 'a', 'state': 'ended', 'run': 'r1', 'result_read': True}, {'id': 'b', 'state': 'running', 'run': 'r2'}]) == 0
