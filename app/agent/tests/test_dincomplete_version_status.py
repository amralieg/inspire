import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import version_status  # noqa: E402


def test_missing_output_incomplete_unpublished_failed_warnings_ready():
    assert version_status.version_status(["genie"], [], True, False) == {"status": "incomplete", "missing": ["genie"], "next_step": "build genie"}
    assert version_status.version_status(["app"], ["app"], False, False)["status"] == "failed"
    assert version_status.version_status(["app"], ["app"], True, True)["status"] == "ready_with_warnings"
