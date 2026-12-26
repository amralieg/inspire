import ast
import tomllib
from pathlib import Path

SRC = Path(__file__).resolve().parents[3] / "scripts" / "c161_genie_rows.py"


def _config_toml():
    tree = ast.parse(SRC.read_text())
    fn = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "config_toml")
    ns = {}
    exec(compile(ast.Module([fn], []), str(SRC), "exec"), ns)
    return ns["config_toml"]


def test_shell_snapshot_disabled_because_serverless_login_shell_is_dash():
    cfg = tomllib.loads(_config_toml()("https://h", "m"))
    assert cfg["features"]["shell_snapshot"] is False


def test_provider_config_intact():
    cfg = tomllib.loads(_config_toml()("https://h", "m"))
    assert cfg["model"] == "m"
    assert cfg["model_providers"]["databricks"]["base_url"] == "https://h/ai-gateway/codex/v1"
    assert cfg["model_providers"]["databricks"]["auth"]["command"] == "sh"


def _parse_rows():
    tree = ast.parse(SRC.read_text())
    fn = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "parse_rows")
    ns = {"re": __import__("re")}
    exec(compile(ast.Module([fn], []), str(SRC), "exec"), ns)
    return ns["parse_rows"]


def test_parse_rows_accepts_suffixed_and_slashed_ids():
    ids = ["REQ-594j", "REQ-449-status", "REQ-456/458-status", "REQ-AUD-16", "REQ-140"]
    text = "\n".join(f"{i}|ALREADY_FIXED|ev {i}" for i in ids) + "\nREQ-999|FIXED|not asked"
    got = _parse_rows()(text, ids)
    assert sorted(got) == sorted(ids)
    assert got["REQ-594j"] == ("ALREADY_FIXED", "ev REQ-594j")
