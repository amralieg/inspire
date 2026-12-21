"""REQ-1460: a native import that aborts the interpreter (rc=-6) must not kill the whole serverless shard. Runs the real probe on a real aborting module."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts"))
from serverless_ci_runner import drop_unimportable, dropped_error, import_probe  # noqa: E402


def _tree(tmp_path, abort):
    (tmp_path / "abortmod1460.py").write_text("import os\nos.abort()\n" if abort else "X = 1\n")
    (tmp_path / "uses_test.py").write_text("import abortmod1460\n")
    (tmp_path / "plain_test.py").write_text("import os\n")
    return str(tmp_path)


def test_req1460_abort_is_reported_as_signal_and_file_dropped(tmp_path):
    root = _tree(tmp_path, abort=True)
    env = os.environ.get("PYTHONPATH")
    os.environ["PYTHONPATH"] = root
    try:
        code, _, sig = import_probe(root, "abortmod1460")
        kept, dropped = drop_unimportable(root, ["uses_test.py", "plain_test.py"], "abortmod1460")
    finally:
        if env is None:
            os.environ.pop("PYTHONPATH", None)
        else:
            os.environ["PYTHONPATH"] = env
    assert code == -6 and sig == "SIGABRT"
    assert kept == ["plain_test.py"] and dropped == ["uses_test.py"]
    assert "uses_test.py" in dropped_error(dropped, "abortmod1460", "rc=-6", True)


def test_req1460_healthy_module_keeps_every_file(tmp_path):
    root = _tree(tmp_path, abort=False)
    env = os.environ.get("PYTHONPATH")
    os.environ["PYTHONPATH"] = root
    try:
        kept, dropped = drop_unimportable(root, ["uses_test.py", "plain_test.py"], "abortmod1460")
    finally:
        if env is None:
            os.environ.pop("PYTHONPATH", None)
        else:
            os.environ["PYTHONPATH"] = env
    assert kept == ["uses_test.py", "plain_test.py"] and dropped == []
