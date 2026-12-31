"""FIXREADY6: a generated MVP's readiness run failed two ways that its repair could not read or avoid.

(a) VALUE_AT_STAKE_FORMULA named {amount}, a column the writer left out of the frame it wrote: the refusal now lists the numeric
    columns the written rows hold, so the repair names one or adds the column.
(b) Spark Connect handed back Decimal and the code gave it to createDataFrame for a DOUBLE field, which pyarrow refuses: the run
    now converts Decimal to float for DOUBLE and FLOAT fields of every createDataFrame schema.
"""
import decimal
import types

import pytest

SCHEMA = [("entity_id", "string"), ("value_at_stake", "double"), ("value", "double"), ("rank", "int")]
VALUE = {"basis": "measured", "kind": "money", "currency": "USD", "amounts": {}, "constants": {},
         "formula": "lead {amount:money} x {value:percent}"}


def test_a_formula_name_the_rows_lack_is_refused_with_the_numeric_columns_the_rows_hold(agent_ns):
    formula, problems = agent_ns["inspire_value_formula"](VALUE, SCHEMA)
    assert formula is None
    text = " ".join(problems)
    assert "{amount} in VALUE_AT_STAKE_FORMULA is neither a numeric column" in text
    assert "the numeric columns of the rows written are value, rank" in text
    assert "add the column to the frame passed to inspire_write_result" in text


def test_a_formula_over_a_written_column_is_still_accepted(agent_ns):
    ok = dict(VALUE, formula="lead value {value:percent} on {rank:number}")
    formula, problems = agent_ns["inspire_value_formula"](ok, SCHEMA)
    assert problems == [] and formula["columns"] == ["value", "rank"]


def _field(name, kind):
    return types.SimpleNamespace(name=name, dataType=types.SimpleNamespace(typeName=lambda: kind))


class PyarrowLikeSession:
    """createDataFrame refuses a Decimal in a double field, the way pyarrow does under Spark Connect."""
    def __init__(self):
        self.seen = None

    def createDataFrame(self, data, schema=None):
        for row in data:
            values = row.values() if isinstance(row, dict) else row
            for field, v in zip(schema.fields, values if not isinstance(row, dict) else [row[f.name] for f in schema.fields]):
                if isinstance(v, decimal.Decimal) and field.dataType.typeName() == "double":
                    raise TypeError(f"Could not convert {v!r} with type decimal.Decimal: tried to convert to double")
        self.seen = list(data)
        return "frame"


SPARK_SCHEMA = types.SimpleNamespace(fields=[_field("entity_id", "string"), _field("amount", "double"), _field("rank", "integer"),
                                             _field("cost", "decimal")])


def test_b_decimal_in_a_double_field_reaches_createdataframe_as_a_float(agent_ns):
    session = PyarrowLikeSession()
    rows = [{"entity_id": "a", "amount": decimal.Decimal("6987.00"), "rank": 1, "cost": decimal.Decimal("2.50")}]
    with pytest.raises(TypeError, match="tried to convert to double"):
        session.createDataFrame(rows, SPARK_SCHEMA)
    agent_ns["inspire_guard_decimals"](session)
    assert session.createDataFrame(rows, SPARK_SCHEMA) == "frame"
    got = session.seen[0]
    assert got["amount"] == 6987.0 and type(got["amount"]) is float
    assert got["cost"] == decimal.Decimal("2.50"), "a DECIMAL field keeps its Decimal"
    assert rows[0]["amount"] == decimal.Decimal("6987.00"), "the caller's rows are not changed"


def test_b_tuples_and_pandas_frames_are_converted_and_the_guard_is_installed_once(agent_ns):
    pd = pytest.importorskip("pandas")
    fix = agent_ns["inspire_decimals_to_float"]
    assert fix([("a", decimal.Decimal("1.5"), 2, decimal.Decimal("3"))], SPARK_SCHEMA) == [("a", 1.5, 2, decimal.Decimal("3"))]
    frame = pd.DataFrame({"entity_id": ["a"], "amount": [decimal.Decimal("4.25")], "rank": [1], "cost": [decimal.Decimal("1")]})
    out = fix(frame, SPARK_SCHEMA)
    assert out["amount"][0] == 4.25 and type(out["amount"][0]) is float
    assert type(frame["amount"][0]) is decimal.Decimal
    session = PyarrowLikeSession()
    agent_ns["inspire_guard_decimals"](session)
    first = session.createDataFrame
    agent_ns["inspire_guard_decimals"](session)
    assert session.createDataFrame is first
    assert agent_ns["inspire_guard_decimals"](None) is None


# REQ-1473: the read side. Spark Connect's toPandas() returns a DECIMAL column as Python Decimal objects, and pandas then stops a
# float * Decimal with "unsupported operand type(s) for *" in the middle of run_use_case, after every step before it has run.
class DecimalFrameStub:
    """A Spark frame whose toPandas() hands back Decimal objects for its DECIMAL columns, the way Spark Connect does."""
    def __init__(self, pdf, fields):
        self._pdf, self.schema = pdf, types.SimpleNamespace(fields=fields)

    def toPandas(self):
        return self._pdf.copy()


def _decimal_field(name, scale):
    return types.SimpleNamespace(name=name, dataType=types.SimpleNamespace(typeName=lambda: "decimal", scale=scale))


def _stub_frame():
    pd = pytest.importorskip("pandas")
    pdf = pd.DataFrame({"entity_id": ["a", "b"], "price": [decimal.Decimal("2.50"), None], "units": [decimal.Decimal("3"), decimal.Decimal("4")],
                        "weight": [1.5, 2.0]})
    fields = [_field("entity_id", "string"), _decimal_field("price", 2), _decimal_field("units", 0), _field("weight", "double")]
    return DecimalFrameStub(pdf, fields)


def test_req1473_a_decimal_column_read_with_topandas_multiplies_with_a_float_column(agent_ns):
    frame = _stub_frame()
    before = frame.toPandas()
    with pytest.raises(TypeError, match="unsupported operand"):
        before["price"] * before["weight"]
    agent_ns["inspire_guard_to_pandas"]([DecimalFrameStub])
    pdf = frame.toPandas()
    cost = pdf["price"] * pdf["weight"]
    assert cost[0] == 3.75 and cost.isna()[1]
    assert str(pdf["price"].dtype) == "float64" and str(pdf["units"].dtype) == "Int64" and list(pdf["units"]) == [3, 4]
    assert list(pdf["entity_id"]) == ["a", "b"] and str(pdf["weight"].dtype) == "float64"


def test_req1473_the_to_pandas_guard_is_installed_once_and_leaves_a_frame_without_decimals_alone(agent_ns):
    pd = pytest.importorskip("pandas")
    agent_ns["inspire_guard_to_pandas"]([DecimalFrameStub])
    first = DecimalFrameStub.toPandas
    agent_ns["inspire_guard_to_pandas"]([DecimalFrameStub])
    assert DecimalFrameStub.toPandas is first
    plain = DecimalFrameStub(pd.DataFrame({"a": [1, 2]}), [_field("a", "long")])
    assert list(plain.toPandas()["a"]) == [1, 2]
    assert agent_ns["inspire_guard_to_pandas"]([]) is None
