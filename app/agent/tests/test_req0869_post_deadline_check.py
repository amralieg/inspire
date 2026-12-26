import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import post_deadline_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return post_deadline_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, [{'name': 'dev703', 'deadline': '2026-12-13T16:15Z', 'posted_at': '2026-12-13T16:40Z'}]) == 1
    assert _run(tmp_path, [{'name': 'dev703', 'deadline': '2026-12-13T16:15Z', 'posted_at': '2026-12-13T16:10Z'}]) == 0
