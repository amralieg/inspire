import os, subprocess, sys, tempfile, unittest, json
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sweep_train as st

HEAD = "| REQ | Asked (UTC) | Ask | State | Lane / branch | Evidence | Live acceptance check | Release | Walk | Kind | Severity |\n|---|---|---|---|---|---|---|---|---|---|---|\n"


def row(req, state, ev, kind="issue", sev="High"):
    return "| %s | d | ask | %s |  | %s | chk | rel | w | %s | %s |\n" % (req, state, ev, kind, sev)


def sh(root, *a):
    return subprocess.run(["git", "-C", root, *a], capture_output=True, text=True, check=True).stdout.strip()


class T(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp()
        sh(self.d, "init", "-q", "-b", "train")
        sh(self.d, "config", "user.email", "a@b.c")
        sh(self.d, "config", "user.name", "t")
        os.makedirs(os.path.join(self.d, "app/docs/requirements"))
        os.makedirs(os.path.join(self.d, "t"))
        open(os.path.join(self.d, "t/test_req_7_ok.py"), "w").write("def test_req_7():\n    assert True\n")
        open(os.path.join(self.d, "t/test_req_8_bad.py"), "w").write("def test_req_8():\n    assert False\n")
        sh(self.d, "add", "-A")
        sh(self.d, "commit", "-qm", "base")
        self.train = sh(self.d, "rev-parse", "HEAD")
        sh(self.d, "checkout", "-q", "-b", "side")
        open(os.path.join(self.d, "x"), "w").write("x")
        sh(self.d, "add", "-A")
        sh(self.d, "commit", "-qm", "side")
        self.side = sh(self.d, "rev-parse", "HEAD")
        sh(self.d, "checkout", "-q", "train")
        rows = (
            row("REQ-7", "OPEN", "sha %s t/test_req_7_ok.py" % self.train[:10])
            + row("REQ-8", "DEV", "sha %s t/test_req_8_bad.py" % self.train[:10])
            + row("REQ-9", "OPEN", "sha %s" % self.side[:10], "feature", "-")
            + row("REQ-10", "OPEN", "nothing", "issue", "Low")
            + row("REQ-11", "DONE", "sha %s" % self.train[:10])
        )
        self.ledger = os.path.join(self.d, "app/docs/requirements/ledger.md")
        open(self.ledger, "w").write("# x\n\n" + HEAD + rows)
        sh(self.d, "add", "-A")
        sh(self.d, "commit", "-qm", "ledger")
        self.ref = "train"
        sh(self.d, "update-ref", "refs/remotes/origin/side", self.side)

    def run_sweep(self, write):
        return st.sweep(self.d, "train", st.LEDGER, None, write, 60, 2)

    def test_classify_counts_and_stable(self):
        a, _ = self.run_sweep(False)
        b, _ = self.run_sweep(False)
        self.assertEqual(st.table(a, {}), st.table(b, {}))
        cls = {v["req"]: v["cls"] for v in a.values()}
        self.assertEqual(cls, {"REQ-7": "CODE-ON-TRAIN", "REQ-8": "CODE-ON-TRAIN", "REQ-9": "CODE-ON-BRANCH", "REQ-10": "NO-CODE"})
        self.assertEqual([v["branch"] for v in a.values() if v["req"] == "REQ-9"], ["side"])

    def test_write_only_passing_test_and_never_done(self):
        res0, coded = self.run_sweep(True)
        self.assertEqual([res0[k]["req"] for k in coded], ["REQ-7"])
        coded = {res0[k]["req"]: v for k, v in coded.items()}
        self.assertRegex(coded["REQ-7"], r"^t/test_req_7_ok\.py:1 @ [0-9a-f]{10}$")
        text = open(self.ledger).read()
        states = {c[0]: c[3] for _, c in st.read_rows(self.ledger)}
        self.assertEqual(states, {"REQ-7": "CODED", "REQ-8": "DEV", "REQ-9": "OPEN", "REQ-10": "OPEN", "REQ-11": "DONE"})
        res, coded2 = self.run_sweep(True)
        self.assertNotIn("REQ-7", [v["req"] for v in res.values()])
        self.assertEqual(coded2, {})
        self.assertEqual(open(self.ledger).read(), text)


if __name__ == "__main__":
    unittest.main()
