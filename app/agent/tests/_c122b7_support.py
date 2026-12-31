"""Shared fixtures for the c122b7 parallel-discovery tests (REQ-1535, REQ-1557, REQ-1558)."""
import json
import os
import sys
import threading
import time
import types

HERE = os.path.dirname(os.path.abspath(__file__))
UNIT = os.path.join(HERE, "unit")
if UNIT not in sys.path:
    sys.path.insert(0, UNIT)

from v120_artifacts_support import make_inspire  # noqa: E402

DEEP = {"formula": "tickets_per_year * minutes_saved", "ramp": [0.25, 0.6, 1.0], "cost": 40000, "low": 30000, "expected": 65000,
        "high": 90000, "inputs": [{"name": "tickets_per_year", "value": 12000, "source": "data"},
                                  {"name": "minutes_saved", "value": 6, "source": "assumption"}]}
THROTTLE = "Error code: 429 - REQUEST_LIMIT_EXCEEDED: too many requests, rate limit hit"


def use_cases(n, prefix="N01-U"):
    return [{"No": f"{prefix}{i:02d}", "Name": f"Use case {i}", "Statement": f"Statement {i}", "Analytics Technique": ""} for i in range(n)]


class Gauge:
    """Counts the calls in flight at once; a call holds its slot for `hold` seconds."""

    def __init__(self, hold=0.05):
        self.hold, self.now, self.peak, self.calls = hold, 0, 0, 0
        self.lock = threading.Lock()

    def enter(self):
        with self.lock:
            self.now += 1
            self.calls += 1
            self.peak = max(self.peak, self.now)
        time.sleep(self.hold)

    def leave(self):
        with self.lock:
            self.now -= 1


def fast_sleep(ns, monkeypatch):
    """Record the back-off waits asked of time.sleep, but sleep at most 5 ms so the suite stays fast."""
    waits, real = [], time.sleep

    def sleep(seconds):
        if seconds >= 1:
            waits.append(seconds)
        real(min(seconds, 0.005))
    monkeypatch.setattr(ns["time"], "sleep", sleep)
    return waits
