import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_go_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return governor_go_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'live': 16, 'cap': 14, 'lookup_models': ['haiku', 'sonnet'], 'eta_sent': False}) == 1
    assert _run(tmp_path, {'live': 13, 'cap': 14, 'lookup_models': ['haiku'], 'eta_sent': True}) == 0
