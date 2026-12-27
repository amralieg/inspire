import json, os, sys, tempfile, unittest, pathlib
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import kind_signal_check as K


class DSL7A(unittest.TestCase):
    def _labels(self):
        return [k["label"] for k in json.loads(K.KINDS.read_text())["kinds"]]

    def test_a_new_kind_without_a_planted_signal_is_reported(self):
        d = json.loads(K.KINDS.read_text())
        have = {n: {"ok": True} for n in self._labels()}
        d["kinds"].append({"id": "brand_new_ai_kind", "label": "Brand new AI kind"})
        with tempfile.TemporaryDirectory() as t:
            p = pathlib.Path(t) / "kinds.json"
            p.write_text(json.dumps(d))
            self.assertEqual(K.problems(p, have), ["kind Brand new AI kind has no planted demo signal"])

    def test_a_failing_planted_signal_is_reported_and_complete_passes(self):
        have = {n: {"ok": True} for n in self._labels()}
        self.assertEqual(K.problems(checks=have), [])
        have["Anomaly"] = {"ok": False}
        self.assertEqual(K.problems(checks=have), ["kind Anomaly planted signal fails its check"])

    def test_the_check_is_wired_into_the_merge_gate(self):
        gate = (pathlib.Path(K.__file__).parent / "premerge-check.sh").read_text()
        self.assertIn("python3 scripts/kind_signal_check.py", gate)


if __name__ == "__main__":
    unittest.main()
