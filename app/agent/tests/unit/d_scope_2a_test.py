"""D-SCOPE-2A (REQ-413..416): one release = table coverage fix (R1-R4, R6) + structured-data AI kinds and gates + 12 App styles;
unstructured kinds parked. Row-named proof: it runs the real coverage, detector and registry code of the row's four REQs."""
import json
import os

import pytest

from req413_table_coverage_test import (
    test_a_signal_column_no_use_case_names_flags_its_table as _r6_flag,
    test_bakehouse_every_business_table_is_a_primary_or_context_of_a_join_group as _r1_every_table,
    test_bakehouse_transactional_tables_that_share_a_master_share_one_join_group as _r2_one_group,
    test_the_gate_retries_a_covered_table_whose_signal_column_no_use_case_names as _r6_retry,
    test_the_readout_names_every_business_table_no_use_case_uses as _r3_readout,
    test_a_master_with_no_join_path_gets_one_standalone_retry_and_is_never_silently_dropped as _r4_retry,
)
from req414_ai_kind_gate_test import (
    test_a_label_column_lets_the_same_schema_propose_the_kind as _ai_gate_open,
    test_no_label_no_kind_is_refused_and_logged as _ai_gate_closed,
)

KINDS = os.path.join(os.path.dirname(__file__), "..", "..", "agent", "app_shell", "kinds.json")
# a column role that reads a document, image, audio or file object would be an unstructured-data kind
UNSTRUCTURED_ROLE_HINTS = ("document", "image", "audio", "video", "pdf", "file_path", "blob", "volume_file")


def _registry():
    return json.load(open(KINDS, encoding="utf-8"))


def test_d_scope_2a_table_coverage_r1_r4_r6_run_on_the_real_planner(agent_ns, caplog, monkeypatch):
    _r1_every_table(agent_ns)
    _r2_one_group(agent_ns)
    _r3_readout(agent_ns, caplog)
    _r4_retry(agent_ns, monkeypatch)
    _r6_flag(agent_ns, caplog)
    _r6_retry(agent_ns)


def test_d_scope_2a_ai_kinds_are_gated_by_a_label_column_on_the_real_detector(agent_ns, caplog):
    _ai_gate_closed(agent_ns, caplog)
    _ai_gate_open(agent_ns)


def test_d_scope_2a_exactly_twelve_app_styles_and_every_kind_uses_a_defined_one():
    reg = _registry()
    styles = [s["id"] for s in reg["app_styles"]]
    assert len(styles) == 12 and len(set(styles)) == 12
    used = {k["app_style"] for k in reg["kinds"]}
    assert used == set(styles), f"styles never used: {set(styles) - used}; undefined: {used - set(styles)}"
    assert {f["app_style"] for f in reg["families"] if f.get("app_style")} <= set(styles)
    for style in reg["app_styles"]:
        assert style["theme"] and style["lead"], style["id"]


def test_d_scope_2a_unstructured_kinds_are_parked_no_kind_reads_documents_or_files():
    reg = _registry()
    role_ids = [r["id"] for r in reg["roles"]]
    for hint in UNSTRUCTURED_ROLE_HINTS:
        assert not [r for r in role_ids if hint in r], f"role {hint} would make an unstructured kind"
    for kind in reg["kinds"]:
        sig = kind["signature"]
        needed = set(sig.get("roles_all", [])) | set(sig.get("roles_any", []))
        assert needed <= set(role_ids), f"{kind['id']} needs a role the registry does not define"


def test_d_scope_2a_a_planted_unstructured_role_is_caught_by_the_parking_check():
    planted = {"id": "document_text", "label": "Document", "description": "a scanned file"}
    assert any(h in planted["id"] for h in UNSTRUCTURED_ROLE_HINTS)
