import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from decided_test_guard import weakened_assertions

DIFF = """--- a/tests/value_map_test.py
+++ b/tests/value_map_test.py
@@ -1,3 +1,3 @@
-    assert total == 15
+    assert total == 16
--- a/tests/other_test.py
+++ b/tests/other_test.py
-    assert x == 1
+    assert x == 2
"""


class DecidedTestGuard(unittest.TestCase):
    def test_changed_assertion_in_a_decided_test_is_flagged_others_are_not(self):
        self.assertEqual(weakened_assertions(DIFF), ["tests/value_map_test.py: assertion removed or changed: assert total == 15"])
        self.assertEqual(weakened_assertions("+++ b/tests/value_map_test.py\n+    assert total == 15\n"), [])
