import os
import subprocess
import sys

import pytest

import _pgimpl


def calls(rc):
    seen = []

    def probe(environ):
        seen.append(dict(environ))
        return rc
    return seen, probe


def test_aborting_binary_with_system_libpq_picks_python_impl():
    seen, probe = calls(-6)
    assert _pgimpl.needs_python_impl({}, probe, lambda name: "libpq.so.5" if name == "pq" else None, lambda: True) is True
    assert len(seen) == 1


@pytest.mark.parametrize("rc", [0, 1])
def test_importable_binary_keeps_default_impl(rc):
    _, probe = calls(rc)
    assert _pgimpl.needs_python_impl({}, probe, lambda name: "libpq.so.5", lambda: True) is False


def test_aborting_binary_without_system_libpq_keeps_default_impl():
    _, probe = calls(-6)
    assert _pgimpl.needs_python_impl({}, probe, lambda name: None, lambda: True) is False


def test_explicit_impl_and_missing_psycopg_never_probe():
    seen, probe = calls(-6)
    assert _pgimpl.needs_python_impl({"PSYCOPG_IMPL": "binary"}, probe, lambda name: "libpq.so.5", lambda: True) is False
    assert _pgimpl.needs_python_impl({}, probe, lambda name: "libpq.so.5", lambda: False) is False
    assert seen == []


def test_psycopg_import_never_kills_the_test_session_interpreter():
    r = subprocess.run([sys.executable, "-c", "import psycopg"], env=dict(os.environ), capture_output=True, text=True)
    assert r.returncode >= 0, (r.returncode, r.stderr[-300:])
