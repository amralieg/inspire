import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import release  # noqa: E402


class MissingAssetTest(unittest.TestCase):
    def test_req_312_a_pinned_asset_the_release_does_not_hold_is_named_as_missing(self):
        pinned = {"app_shell": {"file": "notebook/app_shell.b64", "sha256": "a" * 64, "size": 1},
                  "prompts": {"file": "notebook/prompts.json", "sha256": "b" * 64, "size": 2}}
        listed = [{"file": "notebook/app_shell.b64", "sha256": "a" * 64, "size": 1}]
        with self.assertRaises(SystemExit) as caught:
            release.check_notebook_assets(pinned, listed)
        self.assertIn("prompts (notebook/prompts.json) [missing from the assets]", str(caught.exception))
        stale = [{"file": "notebook/app_shell.b64", "sha256": "c" * 64, "size": 1}, {"file": "notebook/prompts.json", "sha256": "b" * 64, "size": 2}]
        with self.assertRaises(SystemExit) as caught:
            release.check_notebook_assets(pinned, stale)
        self.assertIn("do not carry the build of app_shell", str(caught.exception))


if __name__ == "__main__":
    unittest.main()
