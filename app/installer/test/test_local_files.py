import os
import pathlib
import shutil
import tempfile
import unittest

import support

ROOT_INSTALLER = pathlib.Path(support.INSTALLER_DIR).parent.parent / "inspire_installer.py"


def load_root_installer():
    """The root inspire_installer.py without its last cell, which installs when run."""
    # The build stamps RELEASE_TAG (release.py build --tag); this test loads the unstamped file the same way.
    source = support.release.stamp(ROOT_INSTALLER, "v1.3.0")
    body = source.split("installed, failure = inspire_install_main()")[0]
    namespace = {"__name__": "inspire_installer_under_test"}
    exec(compile(body, str(ROOT_INSTALLER), "exec"), namespace)
    return namespace


class LocalFilesTest(unittest.TestCase):
    def setUp(self):
        self.ns = load_root_installer()
        self.folder = tempfile.mkdtemp(prefix="inspire_local_")
        self.ns["STAGE"] = tempfile.mkdtemp(prefix="inspire_stage_")
        self.addCleanup(shutil.rmtree, self.ns["STAGE"], True)
        self.addCleanup(shutil.rmtree, self.folder, True)

    def test_local_files_setting_never_asks_github(self):
        asked = []

        def opener(*args, **kwargs):
            asked.append(args)
            raise AssertionError("GitHub was asked")
        with self.assertRaises(self.ns["InspireNotInstalled"]) as raised:
            self.ns["acquire"](self.folder, "nb", {"local_files": "1"}, opener=opener, exporter=None)
        self.assertEqual(asked, [])
        self.assertIn("no complete release is next to this installer", str(raised.exception))

    def test_without_the_setting_the_installer_tries_github_first(self):
        asked = []

        def opener(*args, **kwargs):
            asked.append(args)
            raise OSError("no network in this test")
        with self.assertRaises(self.ns["InspireNotInstalled"]):
            self.ns["acquire"](self.folder, "nb", {}, opener=opener, exporter=None)
        self.assertEqual(len(asked), 1)

    def test_local_files_setting_must_be_one_to_skip_github(self):
        asked = []

        def opener(*args, **kwargs):
            asked.append(args)
            raise OSError("no network in this test")
        with self.assertRaises(self.ns["InspireNotInstalled"]):
            self.ns["acquire"](self.folder, "nb", {"local_files": "0"}, opener=opener, exporter=None)
        self.assertEqual(len(asked), 1)


class StageFolderIsPrivateTest(unittest.TestCase):
    def test_the_release_stage_is_one_folder_per_person_never_a_shared_fixed_tmp_path(self):
        ns = load_root_installer()
        shared = os.path.join(tempfile.gettempdir(), "inspire_release")
        self.assertNotEqual(ns["STAGE"], shared)
        if hasattr(os, "getuid"):
            self.assertTrue(ns["STAGE"].endswith(f"_{os.getuid()}"))
