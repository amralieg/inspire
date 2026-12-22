"""REQ-0859 (PRESENT): a second Discover of the same business never deletes the documents the App saved for earlier runs (docs_<session id>).

must-keep: the real _discover_clean_output keeps docs_<session id> folders and deletes only Discover's own output.
must-fail: with _discover_kept_app_docs stubbed to find nothing (the C66-DOCS-EXPORT404 defect), the whole business folder is deleted."""
import types

from v154_mvp_folder_test import APP, _inspire

FOLDER = "/Workspace/Users/sp/inspire_output/acme"


def _clean(agent_ns, stub=None):
    inst = _inspire(agent_ns)
    inst._implement_root_dir = APP
    inst.base_output_dir = inst.session_output_dir = FOLDER
    inst.notebook_output_dir, inst.docs_output_dir = f"{FOLDER}/notebooks", f"{FOLDER}/docs"
    children = [f"{FOLDER}/notebooks", f"{FOLDER}/docs", f"{FOLDER}/docs_1797000000000000001", f"{FOLDER}/log.txt"]
    deleted = []
    inst.w_client = types.SimpleNamespace(workspace=types.SimpleNamespace(
        list=lambda path: [types.SimpleNamespace(path=p) for p in children] if path == FOLDER else [],
        delete=lambda path, recursive=False: deleted.append(path)))
    if stub:
        inst._discover_kept_app_docs = stub
    inst._discover_clean_output()
    return deleted


def test_req0859_must_keep_the_saved_run_documents_survive_a_second_discover(agent_ns):
    deleted = _clean(agent_ns)
    assert FOLDER not in deleted and not any("docs_1797" in p for p in deleted), deleted


def test_req0859_must_fail_a_stub_that_sees_no_saved_documents_wipes_the_folder(agent_ns):
    deleted = _clean(agent_ns, stub=lambda path: set())
    assert FOLDER in deleted, "the planted stub is the 404 defect: the folder with the saved documents is deleted"
