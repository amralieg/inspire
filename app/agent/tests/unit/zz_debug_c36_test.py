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
            if sorted(u[1].lower().split()) == sorted(t[1].lower().split()) and u[1] != t[1]:
                a,b=u[2][0],t[2][0]
                out.append("DIFF " + ";".join(f"{i}:{str(x)[:12]}/{str(y)[:12]}" for i,(x,y) in enumerate(zip(a,b)) if x!=y)); break
    assert False, "K%d " % len(out) + "#".join(out).replace(" ","")[:90] + "|" + str(len(tw))
