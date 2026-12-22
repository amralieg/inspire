import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import scout_lookup_log_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return scout_lookup_log_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, ['Grep', 'Read', 'Bash', 'Edit']) == 1
    assert _run(tmp, ['Grep', 'Agent', 'Read', 'Edit']) == 0
