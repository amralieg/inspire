from pathlib import Path


def test_cross_catalog_relationship_labels_use_full_table_names():
    source = (Path(__file__).parents[4] / "app/frontend/src/lib/tableRelationships.js").read_text()
    formatter = source.split("export const relationshipNameOf", 1)[1].split("export ", 1)[0]
    assert "catalogs.size > 1 ? table" in formatter
