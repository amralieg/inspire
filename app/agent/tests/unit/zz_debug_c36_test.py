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
    ucs = seen[0][1]
    t = [u for u in ucs if str(u[0]).endswith("9")][0]
    same = [u for u in ucs if u[2][0][2] == t[2][0][2] and u is not t]
    msg = f"{t[0]}|{t[1]}|n={len(same)}|" + "|".join(f"{u[0]}:{u[1]}" for u in same[:2])
    assert False, "K " + msg.replace(" ", "_")[:95]
