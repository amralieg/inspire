"""REQ-1485: a generated use-case notebook always parses and every DataFrame built from Python rows has an explicit schema.
Class 1: SyntaxError 'unterminated f-string literal'. Class 2: PySparkValueError CANNOT_DETERMINE_TYPE."""
import logging
import types

BROKEN = 'x = 1\nprint(f"Growth rate distribution:\n{x}")\n'
NO_SCHEMA = 'w = pdf.astype(object)\nrows = inspire_write_result(spark.createDataFrame(w.to_dict("records")), t)\n'


def test_unterminated_fstring_is_unparseable(agent_ns):
    found = agent_ns["implement_unparseable_cell_problems"]([("cell 3", BROKEN)])
    assert len(found) == 1 and "does not parse" in found[0]


def test_createdataframe_without_schema_is_flagged(agent_ns):
    found = agent_ns["implement_dataframe_schema_problems"]([("cell 4", NO_SCHEMA)])
    assert len(found) == 1 and "CANNOT_DETERMINE_TYPE" in found[0] and "line 2" in found[0]


def test_createdataframe_with_schema_is_not_flagged(agent_ns):
    ok = ("spark.createDataFrame(rows, schema)\nspark.createDataFrame(rows, schema=schema)\n"
          "spark.createDataFrame(rows, 'a int, b string')\nspark.createDataFrame(rows, **kw)\n")
    assert agent_ns["implement_dataframe_schema_problems"]([("cell 4", ok)]) == []


def test_cell_problems_chain_includes_the_schema_check(agent_ns):
    cls = next(c for c in agent_ns.values() if isinstance(c, type) and "_implement_cell_problems" in vars(c))
    me = types.SimpleNamespace(_implement_genie_cells=lambda path, purpose: [("cell 4", NO_SCHEMA)])
    found = cls._implement_cell_problems(me, "/nb")
    assert any("without a schema" in p for p in found)


def test_preview_never_submits_a_notebook_that_does_not_parse(agent_ns):
    cls = next(c for c in agent_ns.values() if isinstance(c, type) and "_implement_preview" in vars(c))
    events = []
    me = types.SimpleNamespace(
        _implement_genie_cells=lambda path, purpose: [("cell 3", BROKEN)], logger=logging.getLogger("t"),
        _implement_emit=lambda *a, **k: events.append(a), _job_launcher_cls=None)
    outcome, job_id, run_id = cls._implement_preview(me, "UC1", ("s", "UC1", 1), {}, {}, {}, "/nb", [])
    assert outcome["status"] == "failed" and outcome["launched"] is False and outcome["syntax_blocked"]
    assert "does not parse" in outcome["error"] and events
