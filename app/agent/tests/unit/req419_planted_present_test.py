"""REQ-419 (PRESENT): the build run reads evidence without an AttributeError; a stub that reads through the missing scan loader is caught."""
import logging

from req419_build_elite_evidence_test import Loader, build_run
from v120_livefix_test import uc


def test_real_code_on_a_build_run_does_not_touch_the_missing_loader(agent_ns):  # must-keep
    obj = build_run(agent_ns)
    obj._genie_metadata_only_loader = Loader()
    assert obj._load_elite_evidence([uc("Forecasting", "c.s.channel_lines")])


def test_planted_stub_reading_through_the_missing_scan_loader_raises_the_reported_error(agent_ns):  # planted must-fail
    obj = build_run(agent_ns)
    obj._load_elite_evidence = lambda use_cases: obj.data_loader.get_metadata_evidence(["c.s.channel_lines"])
    try:
        obj._load_elite_evidence([uc("Forecasting", "c.s.channel_lines")])
    except AttributeError as error:
        assert "get_metadata_evidence" in str(error)
    else:
        raise AssertionError("the planted stub should have failed the way the ledger row reports")
