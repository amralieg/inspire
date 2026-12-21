"""Temporary diagnostic for REQ-581 U3: what the signature dedup sees in the twin run."""
import c36_incremental_test as t


def test_diag_twin_merges(monkeypatch):
    original = t._twin_generator

    def patched(obj):
        original(obj)
        inner = obj._dedup_by_signature

        def spy(use_cases, reason, rank=None):
            out = inner(use_cases, reason, rank=rank)
            twins = [u.get("No") for u in use_cases if str(u.get("No", "")).endswith("9")]
            print("DIAG dedup", reason, "in", len(use_cases), "kept", len(out[0]), "log", len(out[1]), "twins", twins[:3],
                  "sig", [(u.get("No"), u.get("Name"), u.get("Analytics Technique"), obj._uc_dedup_signature(u)) for u in use_cases if str(u.get("No", "")).endswith(("9", "0"))][:6])
            return out

        obj._dedup_by_signature = spy

    monkeypatch.setattr(t, "_twin_generator", patched)
    ns = t._agentload.fresh_agent_namespace()
    store = t.CandidateSpark(t.Clock())
    run = t._run(ns, store, 303, twins=True)
    print("DIAG merges", run.merges)
    assert False, "DIAG-STOP"
