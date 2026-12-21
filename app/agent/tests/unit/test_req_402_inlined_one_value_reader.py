"""REQ-402: the history source inlined into every generated notebook reads one-value Grouping columns without any agent-class method.

Fail-first form: before the one-value reader was defined inside the inlined source, the group launch call reached
DatabricksInspire._implement_one_value_columns, a name the generated notebook does not define (NameError). Here the asset source
is executed alone, with no agent class in scope."""
import logging
import os
import re

ASSET = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "app_shell", "result_history.txt")


def _source():
    return open(ASSET, encoding="utf-8").read()


def test_the_inlined_source_defines_the_reader_and_never_names_the_agent_class_method():
    text = _source()
    assert re.search(r"^def inspire_implement_one_value_columns\(", text, re.M)
    assert "DatabricksInspire" not in text
    assert not re.search(r"\bself\._implement_one_value_columns\b|\b_implement_one_value_columns\(", text.replace("inspire_implement_one_value_columns(", ""))


def test_the_launch_one_value_call_runs_with_only_the_inlined_source_in_scope(monkeypatch):
    ns = {"__name__": "inlined_only"}
    exec(compile(_source(), "result_history.txt", "exec"), ns)
    seen = []

    class Frame:
        def __init__(self, n):
            self.n = n

    ns["inspire_rows"] = lambda frame: [{"distinct_values": frame.n}]
    ns["inspire_retry_count"] = lambda fn: fn()

    class Spark:
        def sql(self, sql):
            seen.append(sql)
            return Frame(1 if "AS STRING)), ''), 'no region')" in sql else 3)

    one, unchecked = ns["inspire_group_launch_one_value"](Spark(), "main.s.t", ["region", "segment"])
    assert (one, unchecked) == (["region"], []), (one, unchecked, seen)
    assert len(seen) == 2
