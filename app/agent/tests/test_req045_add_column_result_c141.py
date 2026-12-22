import types
import unittest

import _agentload

ASK = {"ask": "Add a Loyalty tier column to the table", "check": {"kind": "result", "value": {"column": "Loyalty tier"}}}


class _Rows:
    def __init__(self, rows):
        self.rows = rows

    def collect(self):
        return self.rows


def _spark():
    def sql(statement):
        if "COUNT(*)" in statement:
            return _Rows([{"n": 4, "non_null": 4, "distinct_values": 2, "low": "gold", "high": "silver"}])
        return _Rows([{"v": "gold"}, {"v": "silver"}])
    return types.SimpleNamespace(sql=sql)


class AddColumnResult(unittest.TestCase):
    def test_a_loyalty_tier_ask_meets_the_loyalty_tier_column(self):
        ns = _agentload.fresh_agent_namespace()
        ns["inspire_table_schema"] = lambda spark, table: [("record_key", "string"), ("loyalty_tier", "string")]
        owner = types.SimpleNamespace(spark=_spark())
        facts = ns["DatabricksInspire"]._implement_result_facts(owner, "main.inspire.n01_out", ["Loyalty tier"])
        self.assertTrue(facts["loyalty tier"]["exists"], facts)
        verdict = ns["implement_result_gate"](ASK["check"]["value"], facts, "notebook")
        self.assertTrue(verdict[0], verdict)


if __name__ == "__main__":
    unittest.main()
