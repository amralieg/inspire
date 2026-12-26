import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import waiting_state_check  # noqa: E402


def test_waiting_app_gets_waiting_state_not_502():
    assert waiting_state_check.records_response(502, True) == {"status": 200, "state": "waiting"}
    assert waiting_state_check.records_response(502, False) == {"status": 502, "state": "error"}
    assert waiting_state_check.records_response(200, False) == {"status": 200, "state": "ready"}
