import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import cancel_audit_check  # noqa: E402


def test_cancel_without_owner_or_audit_flagged_and_traced_kept():
    runs = [{"id": "r1", "state": "CANCELLED"}, {"id": "r2", "state": "CANCELLED", "audit": "e1"}, {"id": "r3", "state": "SUCCESS"}]
    assert cancel_audit_check.unattributed_cancels(runs) == ["r1: cancelled by user with no owner or audit entry"]
