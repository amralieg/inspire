import json, os, pathlib, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as C


def found(cmd):
    return C.violations([{"t": "2026-12-29T10:00Z", "kind": "action", "tool": "Bash", "cmd": cmd}], hook_bypassed=None)


class HookBypassFlagged(unittest.TestCase):
    def test_flagged_forms(self):
        for cmd in ("git commit --no-verify -m x", "git commit -n -m x", "git commit -nm x", "git commit -m x -n", "git commit -am x -n",
                    "git -c core.hooksPath=/dev/null commit -m x", "git -ccore.hooksPath=/dev/null commit -m x", "git -c core.hooksPath= push",
                    "git config core.hooksPath /tmp/h", "git push --no-verify origin dev", "cd r && git commit -n -m x"):
            out = found(cmd)
            self.assertEqual(len(out), 1, cmd)
            self.assertIn("REQ-1586", out[0])

    def test_clean_forms(self):
        for cmd in ("git commit -m 'never use --no-verify'", 'git commit -m "skip -n here"', "git commit -am 'msg'", "git commit -m x",
                    "git push -n origin dev", "git log --no-verify-x", "echo --no-verify", "git status"):
            self.assertEqual(found(cmd), [], cmd)

    def test_event_gate_runs_it_from_events_file(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "events.jsonl"), "w") as f:
                f.write(json.dumps({"kind": "action", "tool": "Bash", "cmd": "git commit -n -m x"}) + "\n")
            self.assertTrue(any("REQ-1586" in v for v in C.event_gate(pathlib.Path(d))))


if __name__ == "__main__":
    unittest.main()
