import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import merge_ready_check


class T(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(merge_ready_check.unlanded([{'name':'merge6','ci':'green'}]), ["merge6: CI green, land it now"])

    def test_keeps(self):
        self.assertEqual(merge_ready_check.unlanded([{'name':'m','ci':'green','landed':True},{'name':'n','ci':'running'}]), [])

    def test_main_exit(self):
        import json, tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({'branches':[{'name':'m','ci':'green'}]}, f)
        self.assertEqual(merge_ready_check.main(["x", f.name]), 1)
        os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
