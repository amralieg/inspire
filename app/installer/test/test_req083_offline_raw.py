"""REQ-083 (offline installer page part): the offline page advises the RAW import that keeps each file whole, never import-dir.

Must-keep: the real installer starter. Must-fail: a temp copy of the starter whose cli_import no longer uses --format RAW.
"""
import pathlib
import tempfile
import unittest

import support

release = support.release


def load(replace=None):
    stage = pathlib.Path(tempfile.mkdtemp(prefix="req083_"))
    text = release.stamp(release.STARTER, support.VERSION)
    if replace:
        assert replace[0] in text
        text = text.replace(*replace)
    path = stage / "inspire_installer_stamped.py"
    path.write_text(text, encoding="utf-8")
    return release.load_starter(path)


def page_advises_raw(ns):
    body = " ".join(map(str, ns["offline_page"](support.RELEASE_BASE, "/Workspace/Users/someone@example.com/inspire", "/Users/someone@example.com/inspire/inspire_installer", ["no network"])))
    return "--format RAW --overwrite" in body and "import-dir" not in body and "inspire-app.zip" in body


class OfflineRaw(unittest.TestCase):
    def test_must_keep_real_page_names_the_raw_import_for_each_whole_file(self):
        self.assertTrue(page_advises_raw(load()))

    def test_must_fail_planted_copy_without_raw_is_caught(self):
        self.assertFalse(page_advises_raw(load(("--format RAW --overwrite", "--format SOURCE --overwrite"))))


if __name__ == "__main__":
    unittest.main()
