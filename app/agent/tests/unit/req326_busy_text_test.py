import ast
import pathlib
import re

_src = (pathlib.Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py").read_text()
_tree = ast.parse(_src)
_names = {"_THROTTLE_ERROR_MARKERS", "_TIMEOUT_ERROR_MARKERS", "_SERVER_ERROR_MARKERS", "_CLIENT_STATUS_RE", "_ENDPOINT_PERMISSION_MARKERS",
          "_ENDPOINT_MISSING_MARKERS", "IMPLEMENT_QUOTA_RE", "_classify_runtime_error", "implement_busy", "inspire_temperature_rejected"}
_ns = {"re": re}


class SparkWorkCancelled(Exception):
    pass


class SparkWorkTimeout(Exception):
    pass


_ns.update(SparkWorkCancelled=SparkWorkCancelled, SparkWorkTimeout=SparkWorkTimeout)
for node in _tree.body:
    target = node.name if isinstance(node, ast.FunctionDef) else (node.targets[0].id if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name) else None)
    if target in _names:
        exec(compile(ast.Module([node], []), "inspire_lib", "exec"), _ns)


def test_busy_sentence_is_retried_as_busy():
    assert _ns["implement_busy"]("Databricks is busy right now, so wait a minute and try again")


def test_quota_and_denied_are_not_busy():
    assert not _ns["implement_busy"]("RESOURCE_EXHAUSTED: quota exceeded")
    assert not _ns["implement_busy"]("PERMISSION_DENIED: User does not have USE CATALOG")
