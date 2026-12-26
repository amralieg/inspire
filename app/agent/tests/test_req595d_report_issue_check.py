import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import report_issue_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return report_issue_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'buttons': ['Copy diagnostics']}) == 1
    assert _run(tmp_path, {'buttons': ['Report issue'], 'shows_payload': True, 'copy_button': True, 'open_github_button': True, 'copies_on_open': True}) == 0
