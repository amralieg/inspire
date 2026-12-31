import os, sys, unittest

LIVE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts", "live_walk")
sys.path.insert(0, LIVE)
from walk_proxy import BUILT_APP_HEADER, Upstream, WalkProxy, built_app_host

APP = "inspire-rc3-7474654331476930.aws.databricksapps.com"


class BuiltAppUpstream(unittest.TestCase):
    def test_only_sibling_apps_of_the_same_workspace_are_reachable(self):
        self.assertEqual(built_app_host(APP, "inspire-mvp-x-7474654331476930.aws.databricksapps.com"), "inspire-mvp-x-7474654331476930.aws.databricksapps.com")
        for bad in ("evil.com", "x-1.aws.databricksapps.com", "a.com/x-7474654331476930.aws.databricksapps.com", ""):
            self.assertIsNone(built_app_host(APP, bad))

    def test_the_header_picks_the_built_app_upstream_with_the_walk_token(self):
        p = WalkProxy(Upstream(f"https://{APP}", lambda: "t"))
        up = p.upstream_for("inspire-mvp-x-7474654331476930.aws.databricksapps.com")
        self.assertEqual(up.netloc, "inspire-mvp-x-7474654331476930.aws.databricksapps.com")
        self.assertEqual(up.token(), "t")
        self.assertIs(p.upstream_for("evil.com"), p.up)
        self.assertIs(p.upstream_for(None), p.up)
        self.assertEqual(BUILT_APP_HEADER, "X-Walk-Built-App")


if __name__ == "__main__":
    unittest.main()
