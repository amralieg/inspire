import importlib.util
import os

_spec = importlib.util.spec_from_file_location("req413_table_coverage_test", os.path.join(os.path.dirname(__file__), "req413_table_coverage_test.py"))
_base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_base)


def _obj_with_unused_masters(agent_ns):
    obj = _base._obj(agent_ns)
    ucs = [_base._uc([_base._fqtn("bakehouse", t) for t in _base.BAKE_TX])]
    obj._record_table_coverage(_base._bakehouse(), ucs)
    return obj


def test_results_carry_each_unused_table_with_its_stated_reason(agent_ns):
    coverage = _obj_with_unused_masters(agent_ns)._v130_results_keys()["table_coverage"]
    assert coverage["used"] == 3 and coverage["business"] == 6
    assert set(coverage["reasons"]) == {_base._fqtn("bakehouse", t) for t in _base.BAKE_MASTERS}
    assert all(coverage["reasons"].values())


def test_full_coverage_leaves_the_results_without_the_readout(agent_ns):
    obj = _base._obj(agent_ns)
    ucs = [_base._uc([_base._fqtn("bakehouse", t) for t in _base.BAKE_TX | _base.BAKE_MASTERS])]
    obj._record_table_coverage(_base._bakehouse(), ucs)
    assert "table_coverage" not in obj._v130_results_keys()
