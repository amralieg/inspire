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
