import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from parity_fixture_check import problems


def put(root, rel, text=""):
    p = os.path.join(root, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(text)


class ParityFixtureCheck(unittest.TestCase):
    def test_d_parity_one_shared_fixture_read_by_both_runtimes(self):
        with tempfile.TemporaryDirectory() as d:
            put(d, "agent/tests/a_test.py", "open('cases.json')")
            self.assertEqual(problems(d, "cases.json"), ["cases.json is not in shared/", "no JS suite reads cases.json"])
            put(d, "shared/cases.json", "{}")
            put(d, "frontend/test/a.test.mjs", "read('cases.json')")
            self.assertEqual(problems(d, "cases.json"), [])


if __name__ == "__main__":
    unittest.main()
