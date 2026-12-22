import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import own_steps_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return own_steps_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, {'own_steps': ['Economic impact']}) == 1
    assert _run(tmp, {'own_steps': ['Economic impact', 'Brand perception', 'External factors']}) == 0
