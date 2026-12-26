import ast
from pathlib import Path

ASSET = Path(__file__).resolve().parents[2] / "agent" / "app_shell" / "result_history.txt"
NEEDED_NAMES = {"INSPIRE_SHARE_NAMES", "INSPIRE_FULL_SHARE_ACT_MIN", "INSPIRE_AI_HEADLINE_WORDS"}
NEEDED_DEFS = {"inspire_amount", "inspire_share_cuts"}


def _namespace(source):
    tree = ast.parse(source)
    keep = []
    for node in tree.body:
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            keep.append(node)
        elif isinstance(node, ast.FunctionDef) and node.name in NEEDED_DEFS:
            keep.append(node)
        elif isinstance(node, ast.Assign):
            targets = {n.id for t in node.targets for n in ast.walk(t) if isinstance(n, ast.Name)}
            if targets & (NEEDED_NAMES | {"INSPIRE_FULL_SHARE_ACT_PERCENT"}):
                keep.append(node)
    ns = {}
    exec(compile(ast.Module(body=keep, type_ignores=[]), "result_history", "exec"), ns)
    return ns


def _problems(ns):
    cuts = ns["inspire_share_cuts"]
    value = lambda act, review, passed: {"shares": {"act_now_share": str(act), "review_share": str(review)}, "passed": passed}
    found = []
    if cuts(value(0.5, 0.5, 100)) != (20, 100):
        found.append("full-list-act-now-not-capped-at-20-percent")
    if cuts(value(0.5, 0.5, 10)) != (3, 10):
        found.append("full-list-act-now-floor-not-3")
    if cuts(value(0.1, 0.5, 100)) != (10, 60):
        found.append("partial-list-changed")
    if cuts(value(0.5, 0.1, 100)) != (50, 60):
        found.append("partial-list-capped")
    if cuts({"shares": {}, "passed": 5}) is not None:
        found.append("missing-share-not-none")
    if ns["INSPIRE_AI_HEADLINE_WORDS"] != 12:
        found.append("headline-cap-not-12")
    return found


def _mutant(old, new):
    source = ASSET.read_text()
    assert old in source
    return _namespace(source.replace(old, new, 1))


def test_req536_real_asset_splits_a_full_list_into_act_now_and_review_with_a_twelve_word_headline():
    assert _problems(_namespace(ASSET.read_text())) == []


def test_req536_planted_uncapped_act_now_is_caught():
    found = _problems(_mutant("act_now = min(act_now, max(INSPIRE_FULL_SHARE_ACT_MIN, -(-passed * INSPIRE_FULL_SHARE_ACT_PERCENT // 100)))", "pass"))
    assert "full-list-act-now-not-capped-at-20-percent" in found and "full-list-act-now-floor-not-3" in found


def test_req536_planted_floor_and_headline_changes_are_caught():
    assert "full-list-act-now-floor-not-3" in _problems(_mutant("INSPIRE_FULL_SHARE_ACT_MIN, INSPIRE_FULL_SHARE_ACT_PERCENT = 3, 20", "INSPIRE_FULL_SHARE_ACT_MIN, INSPIRE_FULL_SHARE_ACT_PERCENT = 1, 20"))
    assert "headline-cap-not-12" in _problems(_mutant("INSPIRE_AI_HEADLINE_WORDS = 12", "INSPIRE_AI_HEADLINE_WORDS = 40"))
