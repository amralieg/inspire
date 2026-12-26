import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import ci_baseline_compare  # noqa: E402


def _run(tmp_path, data):
    p = pathlib.Path(tmp_path) / "in.json"
    p.write_text(json.dumps(data))
    return ci_baseline_compare.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'failures': ['a'], 'baseline': []}) == 1
    assert _run(tmp_path, {'failures': ['a'], 'baseline': ['a']}) == 0
    assert ci_baseline_compare.check({"failures": ["a", "b"], "baseline": ["a"]}) == ["new failure: b"]
