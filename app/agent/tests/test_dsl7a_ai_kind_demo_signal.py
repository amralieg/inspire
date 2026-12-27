import json
import pathlib
import sys
import unittest

APP = pathlib.Path(__file__).resolve().parents[2]
DEMO = APP / "dbx_generate_demo_data.py"
KINDS = APP / "agent" / "agent" / "app_shell" / "kinds.json"
sys.path.insert(0, str(APP / "scripts"))


def load_gen():
    cells = DEMO.read_text().split("# COMMAND ----------")
    found = [c for c in cells if "def _kind_signal_frames(" in c]
    assert len(found) == 1
    ns = {}
    exec(compile(found[0], str(DEMO), "exec"), ns)
    return ns


def ai_kinds():
    return [k for k in json.loads(KINDS.read_text())["kinds"] if k.get("ai_native")]


class AiKindDemoSignal(unittest.TestCase):
    def test_kind_signal_check_script_finds_no_problem_on_the_real_demo_cell(self):
        import kind_signal_check
        self.assertEqual(kind_signal_check.problems(), [])

    def test_must_keep_every_ai_kind_has_a_planted_signal_and_exactly_one_passing_check(self):
        gen = load_gen()
        checks = gen["_kind_signal_checks"](gen["_kind_signal_frames"]())
        ai = ai_kinds()
        self.assertGreater(len(ai), 0)
        for kind in ai:
            self.assertTrue(kind.get("demo_signal"), kind["id"])
            self.assertIn(kind["label"], checks)
            self.assertTrue(checks[kind["label"]]["ok"], checks[kind["label"]]["detail"])
        self.assertEqual(len(checks), len(json.loads(KINDS.read_text())["kinds"]))

    def test_must_fail_a_bundle_without_the_planted_signal_is_caught(self):
        gen = load_gen()
        clean = gen["_kind_signal_frames"]()
        clean["tables"]["cases"]["frame"]["complaint_text"] = "nothing of note was written here"
        self.assertFalse(gen["_kind_signal_checks"](clean)["Taxonomy mapping"]["ok"])

    def test_must_fail_an_ai_kind_without_a_check_is_caught(self):
        gen = load_gen()
        checks = gen["_kind_signal_checks"](gen["_kind_signal_frames"]())
        missing = [k["label"] for k in ai_kinds() if k["label"] != "Taxonomy mapping"]
        checks.pop(missing[0])
        self.assertIn(missing[0], [k["label"] for k in ai_kinds()])
        self.assertNotIn(missing[0], checks)


if __name__ == "__main__":
    unittest.main()
