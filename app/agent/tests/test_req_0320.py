import importlib.util
import pathlib

_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "journey_gate.py"


def _m():
    s = importlib.util.spec_from_file_location("journey_gate", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_a_red_or_missing_step_is_flagged():
    m = _m()
    ok = {s: "pass" for s in m.STEPS}
    assert m.journey_problems(ok) == []
    assert m.journey_problems({**ok, "agent_answers": "red"}) == ["agent_answers: red"]
    assert m.journey_problems({k: v for k, v in ok.items() if k != "open_app"}) == ["open_app: missing"]
    assert len(m.journey_problems({})) == len(m.STEPS)
