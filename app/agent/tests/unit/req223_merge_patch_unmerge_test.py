import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql

BATCH = "b" * 32


def _version(**over):
    return dict({"record_key": "k1", "valid_from_us": "7", "valid_from": "2026-11-15 01:27:00", "action_owner": None, "action_status": "Done",
                 "action_choice": "merge", "changed_by": "sam.roe@example.com", "action_batch": BATCH, "action_batch_values": '{"action_status":"Done"}'}, **over)


def test_merge_patch_carries_the_close_the_panel_needs_to_offer_unmerge():
    patch = shell_sql.list_row_patch(_version())
    assert patch["_inspire_closed_batch"] == BATCH
    assert patch["_inspire_closed_by"] == "sam.roe@example.com"
    assert patch["_inspire_closed_can_undo"] is True
    assert patch["_inspire_closed_undo"] is False


def test_open_or_undone_patch_offers_no_unmerge():
    assert "_inspire_closed_batch" not in shell_sql.list_row_patch(_version(action_status="New"))
    assert "_inspire_closed_batch" not in shell_sql.list_row_patch(_version(action_batch=None))
    undone = shell_sql.list_row_patch(_version(action_batch_values='{"undo": "%s"}' % BATCH))
    assert undone["_inspire_closed_undo"] is True
