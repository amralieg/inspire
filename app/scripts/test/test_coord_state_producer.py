import json, os, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import coord_state_producer as P
from coord_conduct_check import violations as _all

violations = lambda s, fleet=False: [v for v in _all(s, fleet=fleet) if v.startswith("REQ-14")]

ARGS = dict(dev_merges=2, serverless_runs=3, heartbeat_live=True, builders_visible=True, titles=["a", "b"], slot_cap=2, merge_planned="03:00Z", rc_eta="05:00Z", visible_children=14, child_cap=14)


class CoordStateProducer(unittest.TestCase):
    def test_req1448_1449_1450_producer_fills_the_fields_the_check_reads(self):
        state = P.produce({"coordinator": True}, **ARGS)
        self.assertEqual(violations({"coordinator": True}, fleet=True)[:1], ["REQ-1448 state has no hour"])
        self.assertEqual(violations(state, fleet=True), [])
        self.assertEqual(state["hour"], {"elapsed": True, "dev_merges": 2, "serverless_runs": 3})

    def test_req1448_producer_keeps_other_state_and_a_quiet_hour_is_flagged(self):
        state = P.produce({"builders": [{"name": "w", "state": "closed"}]}, **{**ARGS, "dev_merges": 0})
        self.assertEqual(state["builders"], [{"name": "w", "state": "closed"}])
        self.assertTrue(any("REQ-1448" in v for v in violations(state, fleet=True)))

    def test_req1451_visible_children_below_cap_is_flagged(self):
        state = P.produce({}, **{**ARGS, "visible_children": 9})
        self.assertEqual(violations(state, fleet=True), ["REQ-1451 9 visible children, below the cap of 14"])

    def test_req1451_names_from_the_live_session_list_make_every_live_builder_visible(self):
        builders = [{"name": "b1", "state": "running"}, {"name": "b2", "state": "closed"}]
        state = P.produce({"builders": builders}, **{**ARGS, "visible_children": None, "visible_names": ["b1"], "child_cap": 1})
        self.assertEqual(state["children"], {"visible": 1, "cap": 1, "names": ["b1"]})
        self.assertEqual(violations(state, fleet=True), [])
        state = P.produce({"builders": builders}, **{**ARGS, "visible_children": None, "visible_names": ["other"], "child_cap": 1})
        self.assertEqual(violations(state, fleet=True), ["REQ-1451 live builder b1 is not a visible child"])

    def test_req1451_cli_reads_the_children_file(self):
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["git", "init", "-q", "-b", "dev", d], check=True)
            subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "m"], check=True)
            path, names = os.path.join(d, "state.json"), os.path.join(d, "n.json")
            json.dump({"builders": [{"name": "b1", "state": "running"}]}, open(path, "w"))
            json.dump(["b1", "b2"], open(names, "w"))
            self.assertEqual(P.main([path, "--repo", d, "--ref", "dev", "--child-cap", "2", "--children-file", names]), 0)
            self.assertEqual(json.load(open(path))["children"], {"visible": 2, "cap": 2, "names": ["b1", "b2"]})
            self.assertEqual([v for v in violations(json.load(open(path)), fleet=True) if v.startswith("REQ-1451")], [])

    def test_req1451_cli_derives_children_from_the_live_session_list(self):
        sessions = {"sessions": [{"title": "b1", "state": "STATE_PROCESSING", "parent_session_id": "P"}, {"title": "b2", "state": "STATE_WAITING", "parent_session_id": "P"},
                                 {"title": "old", "state": "STATE_ARCHIVED", "parent_session_id": "P"}, {"title": "x", "state": "STATE_PROCESSING", "parent_session_id": "Q"}]}
        self.assertEqual(P.names_from_sessions(sessions, "P"), ["b1", "b2"])
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["git", "init", "-q", "-b", "dev", d], check=True)
            subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "m"], check=True)
            path, sl = os.path.join(d, "state.json"), os.path.join(d, "s.json")
            json.dump({"builders": [{"name": "b1", "state": "running"}]}, open(path, "w"))
            json.dump(sessions, open(sl, "w"))
            self.assertEqual(P.main([path, "--repo", d, "--ref", "dev", "--child-cap", "2", "--sessions-file", sl, "--parent-session", "P"]), 0)
            self.assertEqual(json.load(open(path))["children"], {"visible": 2, "cap": 2, "names": ["b1", "b2"]})

    def test_req1448_cli_writes_state_json_from_git(self):
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["git", "init", "-q", "-b", "dev", d], check=True)
            subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "m"], check=True)
            path = os.path.join(d, "state.json")
            open(path, "w").write("{}")
            self.assertEqual(P.main([path, "--repo", d, "--ref", "dev", "--serverless-runs", "1", "--heartbeat-live", "--builders-visible", "--titles", "a", "--merge-planned", "03:00Z", "--rc-eta", "05:00Z", "--slot-cap", "1", "--visible-children", "14", "--child-cap", "14"]), 0)
            self.assertEqual(violations(json.load(open(path)), fleet=True), [])

    def test_req1448_conduct_check_produce_subcommand_runs_the_producer(self):
        import conduct_check
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["git", "init", "-q", "-b", "dev", d], check=True)
            subprocess.run(["git", "-C", d, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "m"], check=True)
            path = os.path.join(d, "state.json")
            self.assertEqual(conduct_check.main(["conduct_check.py", "produce", path, "--repo", d, "--ref", "dev", "--serverless-runs", "2"]), 0)
            self.assertEqual(json.load(open(path))["hour"], {"elapsed": True, "dev_merges": 1, "serverless_runs": 2})


if __name__ == "__main__":
    unittest.main()
