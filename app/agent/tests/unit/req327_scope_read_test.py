import pathlib
import sys

_server = str(pathlib.Path(__file__).resolve().parents[2] / "agent" / "app_shell" / "server")
if _server not in sys.path:
    sys.path.insert(0, _server)

import shell_core  # noqa: E402
import shell_db  # noqa: E402


class _Stub:
    def __init__(self, scope):
        self._scope = scope

    def filter_scope(self, page, ident, ws):
        if isinstance(self._scope, Exception):
            raise self._scope
        return self._scope


_F = {"id": "trend", "type": "date_range"}


def test_unreadable_scope_is_a_named_failure_not_a_crash():
    kind, text = shell_core.Shell.unset_filter(_Stub(shell_db.QueryError("warehouse refused")), {}, _F, "page p1", None)
    assert kind == shell_core.CHECK_FAILED
    assert "date filter trend" in text and "scope could not be read" in text


def test_empty_scope_stays_a_note():
    kind, _ = shell_core.Shell.unset_filter(_Stub((0, 0)), {}, _F, "page p1", None)
    assert kind == shell_core.CHECK_NOTE


def test_column_without_dates_stays_a_note():
    kind, _ = shell_core.Shell.unset_filter(_Stub((5, 0)), {}, _F, "page p1", None)
    assert kind == shell_core.CHECK_NOTE
