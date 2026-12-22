"""REQ-AUD-13: a run writes its diagnostics into a zip next to the notebook, and the run guide says how to send it."""
import zipfile


def test_the_zip_lands_next_to_the_notebook_with_the_log_and_the_guide(agent_ns, tmp_path):
    log = tmp_path / "log.txt"
    log.write_text("line one\n")
    path = agent_ns["write_inspire_diagnostics_zip"]("/Users/a/inspire/nb", str(log), {"status": "failed", "session_id": "42", "error": "boom"}, workspace_root=str(tmp_path / "ws"))
    assert path == str(tmp_path / "ws" / "Users" / "a" / "inspire" / "inspire_diagnostics_42.zip")
    with zipfile.ZipFile(path) as archive:
        assert sorted(archive.namelist()) == ["README.txt", "log.txt", "run.json"]
        assert archive.read("log.txt") == b"line one\n"
        assert b'"error": "boom"' in archive.read("run.json")
        assert archive.read("README.txt").decode().strip() == agent_ns["INSPIRE_RUN_GUIDE"]
    assert "Run all" in agent_ns["INSPIRE_RUN_GUIDE"] and "diagnostics" in agent_ns["INSPIRE_RUN_GUIDE"]


def test_no_notebook_path_or_unwritable_folder_writes_nothing(agent_ns, tmp_path):
    write = agent_ns["write_inspire_diagnostics_zip"]
    assert write("", "", {}, workspace_root=str(tmp_path)) == ""
    blocker = tmp_path / "ws"
    blocker.write_text("a file, not a folder")
    assert write("/a/nb", "", {}, workspace_root=str(blocker)) == ""


def test_main_collects_the_diagnostics_on_success_and_on_failure():
    import pathlib
    text = (pathlib.Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py").read_text(encoding="utf-8")
    body = text[text.index("\ndef main():"):]
    assert 'collect_inspire_diagnostics("succeeded"' in body and 'collect_inspire_diagnostics("failed"' in body
