import re
from pathlib import Path

from v120_gate_recalibration_test import make

GENERATED = "Correct Charging Errors to Protect Revenue"
TYPED = "Stop Duplicate and Mispriced Charges"
LIB = Path(__file__).resolve().parents[3] / "inspire_lib.py"


def _agrees(agent_ns):
    obj = make(agent_ns)
    uc = {"No": "N01-U01", "Name": GENERATED, "Analytics Technique": "Controls Testing"}
    obj.carry_user_use_case_names([uc], {"N01-U01": TYPED})
    row = obj._tracking_row_source(uc)
    return uc["Name"] == row["Name"] == row["name_with_technique"] == TYPED


def test_req182_typed_name_reaches_name_and_name_with_technique(agent_ns):
    assert _agrees(agent_ns) is True


def test_req182_must_fail_without_the_one_name_writer(agent_ns):
    agent_ns["inspire_apply_user_use_case_name"] = lambda uc: False
    assert _agrees(agent_ns) is False


def test_req182_call_site_the_write_path_carries_typed_names_before_it_writes(agent_ns):
    src = LIB.read_text()
    calls = [m.start() for m in re.finditer(r"self\.carry_user_use_case_names\(use_cases, self\._existing_user_use_case_names\(\)\)", src)]
    assert calls, "no production caller of carry_user_use_case_names"
    assert "inspire_apply_user_use_case_name(uc)" in src[src.index("def carry_user_use_case_names"):calls[0]]
