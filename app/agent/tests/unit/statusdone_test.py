"""A run that has only started must not write processing_status 'done' (INS-AMR-28, lane c47_i47_statusdone).

The first session row of an unplanned Discover is a placeholder. It said done / 1.0 / completed_on NULL while the job ran,
so any client that reads processing_status (the API, a walk, a script) took a running session for a finished one.
Completion is written only by _finalize_session (ready, 100.0, completed_on set).
"""
import re

from a07_concurrency_merge_test import SESSION_TABLE, _FakeSpark, _writer, ns  # noqa: F401


def test_a_started_session_is_not_written_as_done(ns):
    spark = _FakeSpark()
    _writer(ns, spark, None, "9").initialize_session()
    first = [s for s in spark.statements if SESSION_TABLE in s and "AS processing_status" in s]
    assert first, "the start of a run writes the session row"
    status = re.search(r"'(\w+)' AS processing_status", first[0]).group(1)
    assert status not in ("done", "ready", "failed"), f"a run that has only started wrote processing_status {status!r}"
    assert "CAST(NULL AS TIMESTAMP) AS completed_on" in first[0]
