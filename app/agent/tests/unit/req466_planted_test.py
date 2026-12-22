import csv
import io
import types

import pytest

from v120_artifacts_support import make_inspire
from v120_artifacts_writers_test import portfolio

DROPPED = ("Quality", "Meets your quality bar", "Elite Score", "Quality Score", "Best-of-Best Score", "Priority", "Value", "Feasibility",
           "What we serve", "How it works", "Where the value comes from", "Business Priority Alignment", "Strategic Goals Alignment",
           "Tables Involved", "Data Foundations", "Primary Table", "Suggested Grouping")


@pytest.fixture
def ns(agent_ns, monkeypatch):
    monkeypatch.setattr(agent_ns["workspace"], "ImportFormat", types.SimpleNamespace(AUTO="AUTO"), raising=False)
    return agent_ns


def _header(ns, extra=()):
    obj = make_inspire(ns)
    obj._normalize_usecase = lambda usecase, name: usecase
    if extra:
        obj._EXPORT_FIXED_HEADERS = tuple(obj._EXPORT_FIXED_HEADERS) + tuple(extra)
    obj._generate_csv_catalog("English", "en", portfolio())
    text = next(iter(obj.w_client.workspace.files.values())).decode("utf-8-sig")
    return next(csv.reader(io.StringIO(text)))


def _check(header):
    assert not [c for c in header if c in DROPPED]
    assert "Use Case" in header and "Inspire Score" in header


def test_req466_must_keep_real_export_drops_the_picked_columns(ns):
    _check(_header(ns))


def test_req466_must_fail_planted_keep_list_with_a_dropped_column_is_caught(ns):
    header = _header(ns, extra=("Elite Score",))
    assert "Elite Score" in header
    with pytest.raises(AssertionError):
        _check(header)
