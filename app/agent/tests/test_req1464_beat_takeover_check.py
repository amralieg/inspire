import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import beat_takeover_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return beat_takeover_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'ack_sent': True, 'cron_live': False, 'beat_logged': False}) == 1
    assert _run(tmp_path, {'ack_sent': True, 'cron_live': True, 'beat_logged': True}) == 0
