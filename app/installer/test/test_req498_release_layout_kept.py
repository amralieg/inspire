"""REQ-498 (Amr, later: "ignore this, keep whatever there is now"): the release layout stays four files, never the
two-file layout (installer plus one zip) that was first asked for. Runs the real build and the real manifest check."""
import contextlib
import io
import json
import pathlib
import shutil
import tempfile
import unittest

import support

release = support.release
FOUR = ["inspire-app.zip", "inspire-assets.tar", "inspire_installer.py", "manifest.json"]


class Req498LayoutKept(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp(prefix="inspire_req498_"))
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def built(self):
        with contextlib.redirect_stdout(io.StringIO()):
            return support.build_release(self.tmp)

    def test_must_keep_the_build_still_writes_the_four_release_files(self):
        out = self.built()
        self.assertEqual(sorted(p.name for p in out.iterdir()), FOUR)
        self.assertEqual(sorted(release.load_starter()["RELEASE_FILES"]), FOUR)

    def test_must_fail_a_two_file_release_layout_is_refused(self):
        starter = release.load_starter()
        manifest = json.loads((self.built() / "manifest.json").read_text())
        manifest["files"] = [e for e in manifest["files"] if e["name"] == "inspire-app.zip"]  # installer + one zip only
        with self.assertRaises(SystemExit) as caught:
            release.four_files(manifest, starter)
        self.assertIn("a release lists exactly", str(caught.exception))


if __name__ == "__main__":
    unittest.main()
