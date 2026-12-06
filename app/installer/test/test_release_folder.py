import contextlib
import io
import json
import pathlib
import shutil
import tempfile
import unittest

import support

release = support.release


class FolderCheckTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp(prefix="inspire_folder_check_"))
        with contextlib.redirect_stdout(io.StringIO()):
            self.out = support.build_release(self.tmp, tag=f"{support.VERSION}-rc.2")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def manifest(self, change):
        path = self.out / "manifest.json"
        data = json.loads(path.read_text())
        change(data)
        path.write_text(json.dumps(data))

    def test_a_good_release_folder_passes(self):
        self.assertEqual(release.check_folder(self.out), [])
        self.assertEqual(release.check_folder(self.out, f"{support.VERSION}-rc.2"), [])

    def test_a_planted_bad_sha256_fails(self):
        self.manifest(lambda m: m["files"][0].update(sha256="0" * 64))
        self.assertTrue(any("inspire-app.zip" in f and "sha256" in f for f in release.check_folder(self.out)))

    def test_a_planted_bad_size_fails(self):
        self.manifest(lambda m: m["files"][1].update(size=m["files"][1]["size"] + 1))
        self.assertTrue(any("inspire-assets.tar" in f for f in release.check_folder(self.out)))

    def test_a_changed_file_fails(self):
        with open(self.out / "inspire-app.zip", "ab") as handle:
            handle.write(b"x")
        self.assertTrue(any("inspire-app.zip" in f for f in release.check_folder(self.out)))

    def test_a_truncated_download_fails(self):
        data = (self.out / "inspire-assets.tar").read_bytes()
        (self.out / "inspire-assets.tar").write_bytes(data[:-10])
        self.assertTrue(any("inspire-assets.tar" in f for f in release.check_folder(self.out)))

    def test_a_missing_file_and_a_partial_file_fail(self):
        (self.out / "inspire-app.zip").rename(self.out / "inspire-app.zip.partial")
        failures = release.check_folder(self.out)
        self.assertTrue(any("inspire-app.zip: missing" in f for f in failures))
        self.assertTrue(any("partial" in f for f in failures))

    def test_an_installer_stamped_for_another_tag_fails(self):
        self.assertTrue(any("stamped" in f for f in release.check_folder(self.out, f"{support.VERSION}-rc.3")))
        installer = self.out / "inspire_installer.py"
        installer.write_text(installer.read_text().replace("-rc.2", "-rc.9"))
        failures = release.check_folder(self.out)
        self.assertTrue(failures)

    def test_an_unreadable_manifest_fails_and_an_extra_file_fails(self):
        (self.out / "extra.bin").write_bytes(b"1")
        self.assertTrue(any("extra.bin" in f for f in release.check_folder(self.out)))
        (self.out / "manifest.json").write_text("{")
        self.assertTrue(release.check_folder(self.out))

    def test_the_command_exits_one_on_a_bad_folder_and_zero_on_a_good_one(self):
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(release.command(["verify", "--folder", str(self.out)]), 0)
            self.manifest(lambda m: m["files"][0].update(sha256="0" * 64))
            self.assertEqual(release.command(["verify", "--folder", str(self.out)]), 1)


if __name__ == "__main__":
    unittest.main()
