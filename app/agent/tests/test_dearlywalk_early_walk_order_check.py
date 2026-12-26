import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import early_walk_order_check  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return early_walk_order_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'candidate_installed': False, 'walk_started': True, 'published': True, 'suites_green': True, 'walk_passed': False}) == 1
    assert _run(tmp_path, {'candidate_installed': True, 'walk_started': True, 'published': True, 'suites_green': True, 'walk_passed': True}) == 0
