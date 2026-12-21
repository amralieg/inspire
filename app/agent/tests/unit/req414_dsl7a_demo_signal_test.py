"""D-SL-7A (REQ-414): every AI kind carries its own planted demo-signal generator, one check per kind (a single non-empty text, never shared)."""
from req414_ai_kind_gate_test import AI_KINDS, registry


def test_dsl7a_every_ai_kind_has_its_own_single_demo_signal():
    kinds = {k["id"]: k for k in registry()["kinds"]}
    signals = {}
    for kind_id in AI_KINDS:
        signal = kinds[kind_id].get("demo_signal")
        assert isinstance(signal, str) and signal.strip(), f"{kind_id} has no planted demo signal"
        signals[kind_id] = signal.strip()
    assert len(set(signals.values())) == len(signals), "one check per kind: no two AI kinds share a demo signal"


def test_dsl7a_every_registry_kind_names_a_demo_signal():
    empty = [k["id"] for k in registry()["kinds"] if not str(k.get("demo_signal") or "").strip()]
    assert empty == [], f"kinds without a demo signal: {empty}"
