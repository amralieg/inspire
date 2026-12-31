import contextlib
import io
import urllib.error
import unittest

import support
from test_starter import StarterCase

# REQ-234 (with REQ-115): the installer names its own release tag in the first line it prints, so the tag is visible to the person running it.


class InstallerShowsItsTagTest(StarterCase):
    def test_the_first_line_names_the_release_tag_and_a_tagless_installer_refuses(self):
        tag = self.ns["RELEASE_TAG"]
        self.assertRegex(tag, r"^v\d+\.\d+\.\d+")
        buffer = io.StringIO()
        with contextlib.redirect_stdout(buffer):
            try:
                self.acquire({}, support.FakeGitHub(support.RELEASE_BASE, fail=urllib.error.URLError("no route")))
            except Exception:
                pass
        first = buffer.getvalue().splitlines()[0]
        self.assertIn(f"releases/download/{tag}", first)
        self.ns["RELEASE_TAG"] = ""
        with self.assertRaises(self.ns["InspireReleaseError"]):
            self.ns["release_source"]({})


if __name__ == "__main__":
    unittest.main()
