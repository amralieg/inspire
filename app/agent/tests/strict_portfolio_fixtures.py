"""Shared neutral fixtures for the strict-portfolio rows (REQ-1547, REQ-1548, REQ-1549, D-C122-7).

Above 100 use cases the dedupe, scoring and filter steps run strict; at 100 or fewer they are unchanged.
Fixtures use invented subject words only (no industry, customer or workspace names).
"""
import contextlib
import logging

THRESHOLD = 100
TECHNIQUE = "Time Series Forecasting"


def make_uc(i, name=None, tables=None, **extra):
    uc = {"No": f"UC{i:03d}", "Name": name or f"Forecast weekly demand for item{i}",
          "Statement": f"Plan the weekly stock of item{i}.", "Business Domain": "Domain A",
          "Tables Involved": tables or f"cat.sch.table_{i}", "Analytics Technique": TECHNIQUE,
          "Quality": "Very High Value", "scoring_status": "scored", "Quality Score": 4.0, "Priority": 6.0}
    uc.update(extra)
    return uc


def portfolio(total, dupes=0):
    """`total` use cases; the last `dupes` are near-duplicates of the first `dupes` (same tables, technique, decision
    object; reworded verb and a plural)."""
    distinct = [make_uc(i) for i in range(total - dupes)]
    twins = [make_uc(total - dupes + k, name=f"Predict weekly demand for item{k}s", tables=distinct[k]["Tables Involved"])
             for k in range(dupes)]
    return distinct + twins


def new_instance(ns, **attrs):
    cls = ns["DatabricksInspire"]
    inst = cls.__new__(cls)
    inst.logger = logging.getLogger("strict_portfolio")
    inst.__dict__.update(attrs)
    return inst


@contextlib.contextmanager
def no_step(*_a, **_k):
    yield
