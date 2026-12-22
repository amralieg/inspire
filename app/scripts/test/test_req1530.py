import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import dev_ci_green as D


def run(c, sha="a" * 40):
    return {"status": "completed", "conclusion": c, "headSha": sha}


class Req1530(unittest.TestCase):
    def test_a_list_with_no_green_run_is_red(self):
        self.assertEqual(D.problems([run("failure")] * 200), ["0 of the last 200 dev CI runs succeeded"])

    def test_a_green_latest_run_is_green(self):
        self.assertEqual(D.problems([run("success")] + [run("failure")] * 50), [])

    def test_a_red_latest_run_after_older_green_is_red(self):
        self.assertEqual(len(D.problems([run("failure"), run("success")])), 1)

    def test_main_exits_one_on_a_red_file_and_zero_on_green(self):
        with tempfile.TemporaryDirectory() as t:
            red, green = os.path.join(t, "r.json"), os.path.join(t, "g.json")
            json.dump([run("failure")], open(red, "w"))
            json.dump([run("success")], open(green, "w"))
            self.assertEqual((D.main([red]), D.main([green])), (1, 0))
