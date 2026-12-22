import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import selfwake_ten_minute_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return selfwake_ten_minute_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, [{'id': 'a', 'kind': 'DONE', 'at': '2026-12-14T01:02Z', 'due_at': '2026-12-14T01:12Z', 'acted_at': '2026-12-14T01:20Z'}, {'id': 'b', 'kind': 'BLOCKED', 'at': '2026-12-14T01:02Z', 'due_at': '2026-12-14T01:12Z'}]) == 1
    assert _run(tmp, [{'id': 'a', 'kind': 'DONE', 'at': '2026-12-14T01:02Z', 'due_at': '2026-12-14T01:12Z', 'acted_at': '2026-12-14T01:05Z'}]) == 0
