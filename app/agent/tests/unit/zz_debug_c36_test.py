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
    tw = [u for u in ucs if str(u[0]).endswith("9")][:1]
    out = []
    for t in tw:
        for u in ucs:
            if u[0][:-1] == t[0][:-1] and u[0] != t[0]:
                out.append(repr(u[1:])); out.append(repr(t[1:])); break
    assert False, "KEYS " + " ## ".join(out)[:700]
