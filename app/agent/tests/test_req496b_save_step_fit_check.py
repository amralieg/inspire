import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import save_step_fit_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return save_step_fit_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, [{'viewport': '1280x800', 'scroll_height': 624, 'client_height': 512}]) == 1
    assert _run(tmp_path, [{'viewport': '1280x800', 'scroll_height': 500, 'client_height': 512}, {'viewport': '1440x900', 'scroll_height': 512, 'client_height': 512}]) == 0
