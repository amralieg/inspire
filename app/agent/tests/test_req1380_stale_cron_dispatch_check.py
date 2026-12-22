import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import stale_cron_dispatch_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return stale_cron_dispatch_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp_path):
    assert _run(tmp_path, {'coordinator': 'c90', 'owner': 'c91', 'dispatched': True}) == 1
    assert _run(tmp_path, {'coordinator': 'c90', 'owner': 'c91', 'dispatched': False}) == 0
