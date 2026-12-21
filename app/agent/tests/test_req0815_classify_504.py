"""REQ-0815 (High): Classify 504 on a 5,000-table pick. Fixed on dev by REQ-793 (C65-CLS5K): table model calls run 9 at a time so
the first classify request sorts every table. This runs the real code path (classifyScope with a paced fake model) through node."""
import os
import shutil
import subprocess

import pytest

APP = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
NODE = shutil.which("node")


@pytest.mark.skipif(NODE is None, reason="node not available")
def test_req0815_5000_tables_sorted_in_first_request():
    r = subprocess.run([NODE, "--test", "--test-name-pattern=C65-CLS5K", "backend/test/d2ScopeClassify.test.js"],
                       cwd=APP, capture_output=True, text=True, timeout=300)
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-1000:]
    assert "pass 1" in r.stdout and "fail 0" in r.stdout, r.stdout[-1500:]


def test_req0815_table_concurrency_is_the_fixed_value():
    src = open(os.path.join(APP, "backend", "lib", "scopeClassify.js"), encoding="utf-8").read()
    assert "const TABLE_AT_ONCE = 9;" in src
