import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import cost_red_builder_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return cost_red_builder_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, [{'at': '16:05Z', 'action': 'create_builder', 'burn': 22}]) == 1
    assert _run(tmp_path, [{'at': '16:05Z', 'action': 'create_builder', 'burn': 12}, {'at': '16:06Z', 'action': 'close_builder', 'burn': 22}]) == 0
