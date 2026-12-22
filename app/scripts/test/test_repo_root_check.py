import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from repo_root_check import stray_root_entries


class RepoRoot(unittest.TestCase):
    # REQ-0944: the repo root holds only the allowed entries; a reports/ folder there is flagged.
    def test_reports_folder_flagged(self):
        self.assertEqual(stray_root_entries(["app", "README.md", "reports"]), ["reports"])

    def test_allowed_root_passes(self):
        self.assertEqual(stray_root_entries(["app", "README.md", "LICENSE", "inspire_installer.py", "CLAUDE.md", ".github"]), [])


if __name__ == "__main__":
    unittest.main()
