import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "agent/app_shell/server"))
import shell_pg  # noqa: E402


def test_lakebase_that_cannot_be_found_or_created_falls_back_to_delta_never_by_choice():
    lake = {"kind": shell_pg.LAKEBASE, "database": "d"}
    assert shell_pg.storage_after(lake, RuntimeError("no instance")) == {"kind": "delta", "fallback_from": "lakebase"}
    assert shell_pg.storage_after(lake) == lake
    assert shell_pg.storage_after({"kind": "delta"}, RuntimeError("x")) == {"kind": "delta"}
    assert shell_pg.storage_after(None) == {"kind": "delta"}
