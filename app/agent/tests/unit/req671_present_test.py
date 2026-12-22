"""REQ-671: an AMBER or RED walk on an owner's ask is never left without a lane owner and a re-queue brief; ledger_publish --check fails it.
Planted must-fail: a temp copy of the real ledger_publish.py with the gate disabled lets the AMBER row through; the real module blocks it."""
import importlib.util
import pathlib

SCRIPT = pathlib.Path(__file__).resolve().parents[3] / "scripts" / "ledger_publish.py"
AMBER_NO_OWNER = "| REQ-1 | 2026-12-01 | ask | OPEN |  | Walk AMBER w1 2026-12-02 | check | RC2 |"


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_real_gate_blocks_amber_without_requeue():
    lp = load(SCRIPT, "lp671_real")
    assert len(lp.walk_gate_failures(AMBER_NO_OWNER)) == 1
    assert lp.walk_gate_failures(AMBER_NO_OWNER.replace("| OPEN |  |", "| OPEN | lane-x |").replace("w1 2026-12-02", "w1 2026-12-02; Re-queue: W49.md")) == []


def test_planted_disabled_gate_is_caught(tmp_path):
    src = SCRIPT.read_text(encoding="utf-8")
    broken = src.replace('if walk and walk[0] != "GREEN" and not (', 'if False and walk and walk[0] != "GREEN" and not (')
    assert broken != src
    p = tmp_path / "ledger_publish.py"
    p.write_text(broken, encoding="utf-8")
    lp = load(p, "lp671_broken")
    assert lp.walk_gate_failures(AMBER_NO_OWNER) == []  # the broken copy lets it through ...
    assert len(load(SCRIPT, "lp671_real2").walk_gate_failures(AMBER_NO_OWNER)) == 1  # ... which is exactly what the real module must not do
