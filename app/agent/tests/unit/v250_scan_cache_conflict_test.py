"""REQ-803 (C47-SCALE-F5): runs sharing an Inspire database MERGE into __inspire_scan_cache / the candidate ledger at the same
time; a Delta ConcurrentAppendException must be retried with the shared write-conflict backoff, not fail the Discover run."""
import time

import pytest

CONFLICT = "[DELTA_CONCURRENT_APPEND.WITHOUT_HINT] io.delta.exceptions.ConcurrentAppendException: Files were added by a concurrent update"


class _Spark:
    def __init__(self, errors):
        self.errors = list(errors)
        self.merges = 0

    def sql(self, statement):
        if statement.lstrip().startswith("MERGE"):
            self.merges += 1
            if self.errors:
                raise RuntimeError(self.errors.pop(0))
        return self


@pytest.fixture
def slept(monkeypatch):
    waits = []
    monkeypatch.setattr(time, "sleep", waits.append)
    return waits


def _backend(ns, errors):
    spark = _Spark(errors)
    return ns["InspireScanDeltaBackend"](spark, "c._inspire"), spark


@pytest.mark.parametrize("conflicts", [1, 2])
def test_cache_put_retries_a_concurrent_append_and_continues(agent_ns, slept, conflicts):
    backend, spark = _backend(agent_ns, [CONFLICT] * conflicts)
    backend.cache_put(7, "c.s.t", "fp", {"rows": 1})
    assert spark.merges == conflicts + 1 and len(slept) == conflicts


@pytest.mark.parametrize("conflicts", [1, 2])
def test_ledger_claim_merge_retries_a_concurrent_append(agent_ns, slept, conflicts):
    backend, spark = _backend(agent_ns, [CONFLICT] * conflicts)
    backend._merge_ledger(7, "k", {"fingerprint": "f", "run_id": "r", "card_id": "c"})
    assert spark.merges == conflicts + 1 and len(slept) == conflicts


def test_cache_put_bounds_the_retries(agent_ns, slept):
    backend, spark = _backend(agent_ns, [CONFLICT] * 1000)
    with pytest.raises(agent_ns["InspireWriteConflict"]):
        backend.cache_put(7, "c.s.t", "fp", {})
    assert spark.merges == agent_ns["inspire_write_conflict_attempts"]()


def test_cache_put_does_not_retry_another_error(agent_ns, slept):
    backend, spark = _backend(agent_ns, ["[INSUFFICIENT_PERMISSIONS] Insufficient privileges"])
    with pytest.raises(RuntimeError):
        backend.cache_put(7, "c.s.t", "fp", {})
    assert spark.merges == 1 and slept == []
