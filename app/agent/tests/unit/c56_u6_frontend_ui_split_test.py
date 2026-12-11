"""U6: frontend ui shards are duration-balanced (max shard within 20% of the mean), not `node --test-shard` index."""
import json, os, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / ".github"))
import ci_split  # noqa: E402

SHARDS = 32  # submit_ci.py SHARDS["frontend"]
UI = ROOT / "app" / "frontend" / "test" / "ui"


def _files():
    return sorted(n for n in os.listdir(UI) if n.endswith(".test.mjs"))


def _seconds():
    return json.loads((ROOT / ".github" / "frontend-ui-seconds.json").read_text())


def _skew(per_shard):
    totals = [sum(_seconds().get(n, 0) or 0 for n in names) for names in per_shard]
    return max(totals) / (sum(totals) / len(totals))


def test_index_split_is_unbalanced():
    # node --test-shard=i/N keeps files whose sorted index % N == i-1: the split CI used before this change
    files = _files()
    assert _skew([files[i::SHARDS] for i in range(SHARDS)]) > 1.2


def test_duration_split_is_within_20_percent_and_complete():
    files = _files()
    bins = [names for _, names in ci_split.split(files, _seconds(), SHARDS)]
    assert sorted(n for b in bins for n in b) == files
    assert _skew(bins) <= 1.2


def test_ci_uses_the_duration_split_for_ui_not_test_shard():
    ci = (ROOT / ".github" / "workflows" / "ci.yml").read_text()
    ui = [l for l in ci.splitlines() if "test/ui/*.test.mjs" in l or "frontend-ui-seconds" in l]
    assert ui and not any("--test-shard" in l for l in ui)
    assert any("ci_split.py" in l and "frontend-ui-seconds" in l for l in ci.splitlines())
