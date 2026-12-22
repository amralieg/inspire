import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import install_failure_check  # noqa: E402


def _run(tmp, data):
    p = pathlib.Path(tmp) / "in.json"
    p.write_text(json.dumps(data))
    return install_failure_check.main([str(p)])


def test_violation_flagged_and_clean_input_kept(tmp):
    assert _run(tmp, [{'id': 'r1', 'build': 'SUCCESS', 'install': 'Workload failed'}]) == 1
    assert _run(tmp, [{'id': 'r1', 'build': 'SUCCESS', 'install': 'Workload failed', 'cause': 'c', 'next_step': 'n'}, {'id': 'r2', 'build': 'SUCCESS', 'install': 'SUCCESS'}]) == 0
