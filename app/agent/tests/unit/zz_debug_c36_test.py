import c36_incremental_test as m
import _agentload

def test_dbg():
    ns = _agentload.fresh_agent_namespace()
    store = m.CandidateSpark(m.Clock())
    seen = []
    orig = ns["DatabricksInspire"]._dedup_by_signature
    def spy(self, ucs, reason, rank=None):
        out = orig(self, ucs, reason, rank=rank)
        seen.append((reason, [(u.get("No"), u.get("Name"), self._uc_decision_key(u)) for u in ucs], out[1]))
        return out
    ns["DatabricksInspire"]._dedup_by_signature = spy
    run = m._run(ns, store, 303, twins=True)
    lines = [f"CALLS {len(seen)} merges {run.merges}"]
    for r, ucs, log in seen[:6]:
        lines.append(f"{r}: n={len(ucs)} log={len(log)}")
        for x in ucs[:6]:
            lines.append(f"   {x}")
    assert False, " | ".join(lines)[:5000]
