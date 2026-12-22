import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import rc_eta_line_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return rc_eta_line_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, ['status only']) == 1
    assert _run(tmp, ['RC ETA: 15:10Z / features open 12/463 / Critical 1 / High 20 / basis: 4/h, 5 builders\\nrest']) == 0
