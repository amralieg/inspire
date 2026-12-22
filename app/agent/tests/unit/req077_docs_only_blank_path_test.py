"""REQ-077: a blank json_file_path is no documents-only run, so the catalog files are still requested."""
from v120_artifacts_support import make_inspire
from v180_language_artifacts_test import ns  # noqa: F401


def test_req077_a_blank_json_file_path_does_not_make_the_run_documents_only(ns):
    obj = make_inspire(ns)
    obj.json_file_path = "   "
    assert [step for _s, step in obj._requested_language_artifacts("English")] == ["Markdown Catalog", "CSV Catalog"]
    obj.json_file_path = "/Volumes/c/s/v/run.json"
    assert [step for _s, step in obj._requested_language_artifacts("English")] == []
