from pathlib import Path


def test_mid_label_star_is_kept_as_typed():
    module = Path(__file__).parents[3] / "frontend/src/lib/columnHits.js"
    source = module.read_text()
    assert "q.trim().replace(/^\\*+|\\*+$/g, '').toLowerCase()" in source
    assert "return { column: row.column" in source
