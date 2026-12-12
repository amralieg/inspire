"""REQ-586a (Amr: "NEVER EVER tag any pii ... existing tags are fine, just make sure they are preserved"): the agent-side identity tags.
inspire_identity_tags takes only business, session id and launcher source, so no launching person can reach a job tag, and its key set is frozen."""
import ast
import os

LIB = os.path.join(os.path.dirname(__file__), "..", "..", "..", "inspire_lib.py")
KEYS = {"dbx_inspire_ai_business", "dbx_inspire_ai_session", "dbx_inspire_ai_session_id", "dbx_inspire_ai_launcher_source",
        "inspire_version", "dbx_inspire_ai_version"}


def _tags_fn():
    tree = ast.parse(open(LIB, encoding="utf-8").read())
    want = {"inspire_test_tags", "inspire_run_tags", "inspire_identity_tags"}
    body = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in want]
    consts = [n for n in tree.body if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") in ("__AGENT_VERSION__", "INSPIRE_VERSION_TAGS", "INSPIRE_TEST_TAG")]
    ns = {}
    exec(compile(ast.Module(consts + body, []), LIB, "exec"), ns)
    return ns["inspire_identity_tags"]


def test_identity_tag_keys_are_frozen_and_signature_has_no_person():
    fn = _tags_fn()
    assert list(fn.__code__.co_varnames[:fn.__code__.co_argcount]) == ["business", "session_id", "launcher_source"]
    tags = fn("Acme", 424242, "app")
    assert set(tags) == KEYS, sorted(set(tags) ^ KEYS)
    for key, value in tags.items():
        low = str(value).lower()
        assert "@" not in low and "zelda" not in low, f"{key}={value}"
