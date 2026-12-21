"""D-SL-7A (Amr): every AI kind gets a planted demo-signal generator; the one-check-per-kind demo rule stays.
Runs the real generator cell of dbx_generate_demo_data.py (no Spark) against the kinds registry."""
import json
import pathlib

import pytest

APP = pathlib.Path(__file__).resolve().parents[2]
DEMO = APP / "dbx_generate_demo_data.py"
KINDS = APP / "agent" / "agent" / "app_shell" / "kinds.json"


@pytest.fixture(scope="module")
def gen():
    cells = DEMO.read_text().split("# COMMAND ----------")
    found = [c for c in cells if "def _kind_signal_frames(" in c]
    assert len(found) == 1
    ns = {}
    exec(compile(found[0], str(DEMO), "exec"), ns)
    return ns


@pytest.fixture(scope="module")
def bundle(gen):
    return gen["_kind_signal_frames"]()


def _ai_kinds():
    return [k for k in json.loads(KINDS.read_text())["kinds"] if k.get("ai_native")]


def test_every_ai_kind_has_a_planted_signal_text_and_exactly_one_passing_check(gen, bundle):
    ai = _ai_kinds()
    assert len(ai) == 11
    checks = gen["_kind_signal_checks"](bundle)
    for kind in ai:
        assert kind.get("demo_signal"), f"{kind['id']}: no demo_signal text"
        assert [n for n in checks if n == kind["label"]] == [kind["label"]], f"{kind['label']}: not exactly one check"
        assert checks[kind["label"]]["ok"], f"{kind['label']}: {checks[kind['label']]['detail']}"
    assert len(checks) == len(json.loads(KINDS.read_text())["kinds"])  # one check per kind stays


def test_a_bundle_without_the_planted_signal_fails_the_ai_kind_check(gen):
    clean = gen["_kind_signal_frames"]()
    clean["tables"]["cases"]["frame"]["complaint_text"] = "plain unrelated text with no reason words"
    checks = gen["_kind_signal_checks"](clean)
    assert not checks["Taxonomy mapping"]["ok"]
