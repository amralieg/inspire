import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import selfwake_log_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return selfwake_log_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, {'due': ['01:10Z'], 'logged': []}) == 1
    assert _run(tmp, {'due': ['01:10Z'], 'logged': ['01:10Z']}) == 0
