import ctypes.util
import importlib.util
import subprocess
import sys


def binary_probe(environ):
    return subprocess.run([sys.executable, "-c", "import psycopg"], env=dict(environ), capture_output=True).returncode


def needs_python_impl(environ, probe=binary_probe, find_library=ctypes.util.find_library, installed=lambda: importlib.util.find_spec("psycopg") is not None):
    return not environ.get("PSYCOPG_IMPL") and installed() and probe(environ) < 0 and bool(find_library("pq"))
