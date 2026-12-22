import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import ledger_conduct_check as lc

REMOVED = """--- a/app/agent/tests/test_a.py
+++ b/app/agent/tests/test_a.py
@@ -1,3 +1,2 @@
-    assert out == 1
-    assert status == 403
+    assert out == 1
"""
KEPT = """--- a/app/agent/tests/test_a.py
+++ b/app/agent/tests/test_a.py
@@ -1,2 +1,3 @@
-    assert out == 1
+    assert out == 2
+    assert status == 403
--- a/app/agent/agent/x.py
+++ b/app/agent/agent/x.py
-    assert ready
"""


def test_D44_a_diff_that_removes_more_test_assertions_than_it_adds_is_flagged():
    assert lc.weakened_tests(REMOVED) == [("app/agent/tests/test_a.py", "weakened_test")]


def test_D44_a_diff_that_keeps_every_assertion_and_a_source_only_removal_pass():
    assert lc.weakened_tests(KEPT) == []
