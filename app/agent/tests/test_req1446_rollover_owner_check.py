import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import rollover_owner_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return rollover_owner_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'owner': 'c91', 'successor': 'c93', 'heartbeat_live': False}) == 1
    assert _run(tmp_path, {'owner': 'c93', 'successor': 'c93', 'heartbeat_live': True}) == 0
