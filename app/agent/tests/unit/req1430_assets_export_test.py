import importlib.util
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _mod():
    spec = importlib.util.spec_from_file_location("assets_serverless", os.path.join(ROOT, "release", "build_assets_serverless.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_export_returns_the_exact_bytes_written_to_the_file_target(monkeypatch):
    mod = _mod()
    payload = bytes(range(256)) + b"\r\n\x00tail"
    seen = {}

    def fake_cli(profile, *args, stdin=None):
        target = args[args.index("--file") + 1]
        with open(target, "wb") as handle:
            handle.write(payload)
        seen["args"] = args
        return "stdout noise that must not be returned"

    monkeypatch.setattr(mod, "cli", fake_cli)
    assert mod.export("p", "/w/assets.part001") == payload
    assert "--format" in seen["args"] and seen["args"][seen["args"].index("--format") + 1] == "AUTO"


def test_export_does_not_return_stdout_text(monkeypatch):
    mod = _mod()
    monkeypatch.setattr(mod, "cli", lambda profile, *args, stdin=None: open(args[args.index("--file") + 1], "wb").write(b"\xff\xfe") and "text")
    assert mod.export("p", "/w/x") == b"\xff\xfe"
