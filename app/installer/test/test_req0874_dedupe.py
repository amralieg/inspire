import support

setup = support.load_setup()


def test_read_catalogs_lists_each_picked_catalog_once_in_pick_order():
    ctx = {"CATALOG": "inst", "DATA_CATALOGS": ["b", "a", "b", "inst", "a"]}
    assert setup._read_catalogs(ctx) == ["b", "a"]
    assert setup._read_catalogs({**ctx, "SCHEMA_MODE": True}) == ["b", "a", "inst"]
