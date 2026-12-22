import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import page_fold_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return page_fold_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, {'pages': ['Story', 'Save'], 'story_sections': [], 'accept_saves_on_terms': False}) == 1
    assert _run(tmp, {'pages': ['Story', 'Terms'], 'story_sections': [{'name': 'Ramp and cost', 'collapsed': True}, {'name': 'Credit', 'collapsed': True}, {'name': 'Confidence', 'collapsed': True}, {'name': 'Market data', 'collapsed': True}], 'accept_saves_on_terms': True}) == 0
