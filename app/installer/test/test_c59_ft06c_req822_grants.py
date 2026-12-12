"""REQ-822 (c59 ft06c): "next time insure installer grant all required permissions".

Strict criterion: every read privilege the walk identity needs on a data catalog (scripts/grant_walk_identity.py READ)
is also granted by the installer's per-catalog read grant for the App service principal, so no grant is left to hand.
"""
import importlib.util
import pathlib
import unittest

import support

setup = support.load_setup()
APP = pathlib.Path(__file__).resolve().parents[2]  # app/
_spec = importlib.util.spec_from_file_location("grant_walk_identity_ft06c", APP / "scripts" / "grant_walk_identity.py")
gw = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gw)


class Req822InstallerGrantsEveryWalkPrivilege(unittest.TestCase):
    # FINDING (REQ-822): READ VOLUME is in the walk grant (scripts/grant_walk_identity.py:11) but not in the installer's SCAN_GRANTS
    # (installer/inspire_setup.py:15, used by _scan_grant at :1925). Not fixed here; remove the decorator when the installer grants it.
    @unittest.expectedFailure
    def test_req822_installer_catalog_read_grant_covers_every_walk_privilege(self):
        granted = {p.strip() for p in setup._scan_grant("sp", "cat").split(" ON ")[0][len("GRANT "):].split(",")}
        missing = sorted(set(gw.READ) - granted)
        self.assertEqual(missing, [], f"REQ-822: installer catalog grant lacks {missing} that the walk identity needs")


if __name__ == "__main__":
    unittest.main()
