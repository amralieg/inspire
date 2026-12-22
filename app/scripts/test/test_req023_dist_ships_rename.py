import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from dist_fresh_check import stale_sources

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))


class Req023DistShipsRename(unittest.TestCase):
    def test_built_app_is_rebuilt_after_the_rename_fix(self):
        srcs = ["app/frontend/src/lib/useCaseFields.js", "app/frontend/src/components/GenerateDocsDialog.jsx"]
        self.assertEqual(stale_sources(REPO, srcs, "app/frontend/dist"), [])


if __name__ == "__main__":
    unittest.main()
