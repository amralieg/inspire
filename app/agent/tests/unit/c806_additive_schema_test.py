"""REQ-806 T-806-05: an upgrade never removes users' work. The agent only adds columns; it never drops or renames a column,
and it drops a table only when it is a scratch table it created itself (stage tracking, or an Inspire-owned table name).
The one rename is the old tracking column name moving to the current name, which keeps the data."""
import pathlib
import re

AGENT = pathlib.Path(__file__).resolve().parents[2] / "agent"
SOURCES = [AGENT / "inspire_lib.py", *sorted((AGENT / "app_shell" / "server").glob("*.py"))]


def _code(p):
    return [(i + 1, l) for i, l in enumerate(p.read_text().splitlines()) if not l.lstrip().startswith("#")]


def test_no_column_drop_rename_or_schema_drop():
    bad = [f"{p.name}:{n}" for p in SOURCES for n, l in _code(p)
           if re.search(r"\bDROP\s+(COLUMN|SCHEMA|CATALOG|DATABASE)\b|\bRENAME\s+(COLUMN|TO)\b|\bDROP\s+COLUMNS\b", l, re.I)
           and "RENAME COLUMN {legacy} TO {current}" not in l]
    assert bad == [], f"destructive schema change at {bad}"


def test_table_drops_only_target_scratch_or_owned_names():
    ok = re.compile(r"stage_tracking_table|inspire_table_name\(|inspire_owned_table\(|inspire_lakebase_view_ref\(", re.I)
    bad = [f"{p.name}:{n}" for p in SOURCES for n, l in _code(p)
           if re.search(r"\bDROP\s+(TABLE|VIEW)\b", l, re.I) and not ok.search(l)
           and not re.search(r"DROP\s+(TABLE|VIEW)\b[^\"']*\|", l, re.I) and "_IMPLEMENT_WRITE_SQL_RE" not in l]
    assert bad == [], f"drop of a table that Inspire did not create at {bad}"
