import re
from pathlib import Path

WALKS = Path(__file__).resolve().parents[3] / "scripts" / "live_walk"
HARDCODED = re.compile(r"pick \d+ tables'")


def hardcoded(sources):
    return sorted(name for name, text in sources.items() if HARDCODED.search(text))


def test_no_walk_row_title_hardcodes_the_number_of_tables():
    sources = {p.name: p.read_text(encoding="utf-8") for p in WALKS.glob("*.mjs")}
    assert sources
    assert hardcoded(sources) == []
    assert "pick ${TABLES.length} tables" in sources["journey.mjs"]


def test_a_hardcoded_pick_n_tables_title_is_caught_and_a_computed_one_passes():
    assert hardcoded({"w.mjs": "row(ctx, 'W03', 'Wizard: pick 4 tables', f)"}) == ["w.mjs"]
    assert hardcoded({"w.mjs": "row(ctx, 'W03', `Wizard: pick ${TABLES.length} tables`, f)"}) == []
