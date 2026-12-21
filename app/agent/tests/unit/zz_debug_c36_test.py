import c36_incremental_test as m
import _agentload

def test_dbg():
    ns = _agentload.fresh_agent_namespace()
    store = m.CandidateSpark(m.Clock())
    seen = []
    cnt = {"calls": 0, "out": 0, "twins": 0}
    orig_tg = m._twin_generator
    def tg(obj):
        gen = obj._process_batch_with_retry
        def w(*a, **k):
            cnt["calls"] += 1
            out = gen(*a, **k)
            cnt["out"] += len(out or [])
            return out
        obj._process_batch_with_retry = w
        orig_tg(obj)
    m._twin_generator = tg
    orig = ns["DatabricksInspire"]._dedup_by_signature
    def spy(self, ucs, reason, rank=None):
        seen.append(len(ucs))
        return orig(self, ucs, reason, rank=rank)
    ns["DatabricksInspire"]._dedup_by_signature = spy
    run = m._run(ns, store, 303, twins=True)
    assert False, f"calls={cnt['calls']} out={cnt['out']} dd={seen[:4]} merges={len(run.merges)}"
