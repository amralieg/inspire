import importlib.util
import os

_spec = importlib.util.spec_from_file_location("req413_table_coverage_test", os.path.join(os.path.dirname(__file__), "req413_table_coverage_test.py"))
_base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_base)


def _keys(agent_ns, status):
    agent_ns["TECHNICAL_CONTEXT"]["ai_function_status"] = status
    try:
        return _base._obj(agent_ns)._v130_results_keys()
    finally:
        agent_ns["TECHNICAL_CONTEXT"].pop("ai_function_status", None)


def test_results_name_each_function_the_probe_found_unavailable(agent_ns):
    keys = _keys(agent_ns, {"ai_forecast": "unavailable", "ai_decide": "available", "ai_enrich": "unknown", "vector_search": "unavailable"})
    assert keys["ai_function_fallbacks"] == ["ai_forecast", "vector_search"]


def test_no_unavailable_function_leaves_the_results_without_the_readout(agent_ns):
    assert "ai_function_fallbacks" not in _keys(agent_ns, {"ai_forecast": "available", "ai_enrich": "unknown"})
