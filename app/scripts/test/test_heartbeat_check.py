import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import heartbeat_check


class T(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(heartbeat_check.silent([{'id':'c99','cron_live':False}]), ["c99: no live heartbeat cron, recreate it"])

    def test_keeps(self):
        self.assertEqual(heartbeat_check.silent([{'id':'c99','cron_live':True}]), [])

    def test_main_exit(self):
        import json, tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({'coordinators':[{'id':'c99'}]}, f)
        self.assertEqual(heartbeat_check.main(["x", f.name]), 1)
        os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
