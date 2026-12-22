import unittest

import support

setup = support.load_setup()


class RefusedScope(unittest.TestCase):
    def test_unity_catalog_never_requested_and_valid_scopes_kept(self):
        original = setup.app_user_scopes
        setup.app_user_scopes = lambda text: ["unity-catalog", "sql", "files"]
        try:
            scopes = setup.inspire_app_scopes("")
        finally:
            setup.app_user_scopes = original
        self.assertNotIn("unity-catalog", scopes)
        self.assertIn("sql", scopes)
        self.assertIn("files", scopes)


if __name__ == "__main__":
    unittest.main()
