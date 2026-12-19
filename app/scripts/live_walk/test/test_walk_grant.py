import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_grant import grant_app_manage


class FakeApps:
    def __init__(self, apps): self.apps, self.calls = apps, []
    def list(self): return self.apps
    def update_permissions(self, app_name, access_control_list): self.calls.append((app_name, access_control_list))


class FakeW:
    def __init__(self, apps): self.apps = FakeApps(apps)


class App:
    def __init__(self, name, url): self.name, self.url = name, url


class GrantManage(unittest.TestCase):
    # REQ-189 L07: the uninstall route is managers-only (403 "Only an App manager can uninstall an MVP"); the walk SP only had CAN_USE,
    # so L07 failed on every walk. The walk job grants its own SP CAN_MANAGE on the scratch App it walks, matched by URL.
    def test_grants_walk_sp_can_manage_on_the_app_matching_the_url(self):
        w = FakeW([App("other", "https://other.x"), App("mine", "https://mine.x/")])
        self.assertEqual(grant_app_manage(w, "https://mine.x", "sp-1"), "mine")
        name, acl = w.apps.calls[0]
        self.assertEqual(name, "mine")
        self.assertEqual((acl[0].service_principal_name, str(acl[0].permission_level.value)), ("sp-1", "CAN_MANAGE"))

    def test_unknown_app_grants_nothing(self):
        w = FakeW([App("other", "https://other.x")])
        self.assertIsNone(grant_app_manage(w, "https://mine.x", "sp-1"))
        self.assertEqual(w.apps.calls, [])


if __name__ == "__main__":
    unittest.main()
