import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import missing_catalog_check  # noqa: E402


def test_source_with_unknown_catalog_gets_table_choices_and_known_catalog_none():
    got = missing_catalog_check.table_choices(["gone.s.t", "main.s.t"], ["main"], {"gone.s.t": ["main.s.t2"]})
    assert got == {"gone.s.t": ["main.s.t2"]}
