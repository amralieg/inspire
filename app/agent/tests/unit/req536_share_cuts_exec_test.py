import ast
import math
from pathlib import Path

ASSET = Path(__file__).resolve().parents[2] / "agent" / "app_shell" / "result_history.txt"
NAMES = ("act", "watch", "rest")


def load(source):
    tree = ast.parse(source)
    keep = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "inspire_share_cuts"]
    assigns = [n for n in tree.body if isinstance(n, ast.Assign) and any(
        isinstance(t, ast.Tuple) and [e.id for e in t.elts] == ["INSPIRE_FULL_SHARE_ACT_MIN", "INSPIRE_FULL_SHARE_ACT_PERCENT"] for t in n.targets)]
    ns = {"_inspire_math": math, "INSPIRE_SHARE_NAMES": NAMES, "inspire_amount": lambda v: None if v is None else float(v)}
    exec(compile(ast.Module(body=assigns + keep, type_ignores=[]), "result_history", "exec"), ns)
    return ns["inspire_share_cuts"]


def cuts(fn, passed, act, watch):
    return fn({"passed": passed, "shares": {"act": act, "watch": watch, "rest": 0}})


def test_req536_a_fully_flagged_list_caps_act_now_at_max_3_or_20_percent():
    fn = load(ASSET.read_text())
    assert cuts(fn, 100, 0.9, 0.1) == (20, 100)
    assert cuts(fn, 10, 0.9, 0.1) == (3, 10)


def test_req536_keep_a_list_not_fully_flagged_keeps_its_act_now_share():
    fn = load(ASSET.read_text())
    assert cuts(fn, 100, 0.5, 0.2) == (50, 70)


def test_req536_planted_uncapped_copy_is_caught():
    planted = ASSET.read_text().replace("        act_now = min(act_now, max(INSPIRE_FULL_SHARE_ACT_MIN, -(-passed * INSPIRE_FULL_SHARE_ACT_PERCENT // 100)))\n", "        pass\n")
    assert planted != ASSET.read_text()
    assert cuts(load(planted), 100, 0.9, 0.1) != (20, 100)
