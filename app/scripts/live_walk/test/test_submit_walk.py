import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from submit_walk import job_spec, CLASSIC_MAX_WORKERS


class JobSpec(unittest.TestCase):
    # REQ-1427: a failed walk was run again by the platform, repeating every start the first run made; a walk task never retries.
    def test_walk_task_never_retries(self):
        t = job_spec("n", "/Workspace/x", "https://app", "s.mjs", ["--row", "genie"])["tasks"][0]
        self.assertEqual(t["max_retries"], 0)
        self.assertEqual(t["spark_python_task"]["parameters"][-2:], ["--row", "genie"])

    # REQ-761-c27: a walk that cannot run on serverless runs on an ephemeral job cluster (created by the submit, gone after the run),
    # autoscaled up to a stated cap so parallel walks do not each pay for a cluster.
    def test_classic_walk_uses_an_ephemeral_capped_job_cluster(self):
        spec = job_spec("n", "/Workspace/x", "https://app", "s.mjs", [], classic={"node_type_id": "nt", "spark_version": "sv", "max_workers": 99})
        t = spec["tasks"][0]
        self.assertEqual(t["new_cluster"]["autoscale"], {"min_workers": 1, "max_workers": CLASSIC_MAX_WORKERS})
        self.assertEqual((t["new_cluster"]["node_type_id"], t["new_cluster"]["spark_version"]), ("nt", "sv"))
        self.assertNotIn("environment_key", t)
        self.assertNotIn("environments", spec)
        self.assertEqual(t["max_retries"], 0)

    # REQ-1151: three walks (q1151, q1151r1, q1151r2) died at L01 because --app was a mistyped host or a bare App name; the walker's fetch then
    # threw "Failed to parse URL". The submit now refuses an --app that is not a full http(s) URL, before any job is created.
    def test_app_must_be_a_full_url(self):
        for bad in ("inspire-c98-x", "inspire-c98-x.azure.databricksapps.com", "", "ftp://x"):
            with self.assertRaises(ValueError):
                job_spec("n", "/Workspace/x", bad, "s.mjs", [])
        self.assertEqual(job_spec("n", "/Workspace/x", "https://a.example/", "s.mjs", [])["tasks"][0]["spark_python_task"]["parameters"][3], "https://a.example/")

    # REQ-1151 (q1151r21 run 166945615013288): the walk was given the repo path app/scripts/live_walk/lifecycle.mjs, but the scripts are imported flat into
    # <base>/_scripts, so node died with MODULE_NOT_FOUND. A repo-relative path under live_walk/ resolves to the flat script name.
    def test_repo_relative_script_path_resolves_to_the_flat_name(self):
        for given in ("app/scripts/live_walk/lifecycle.mjs", "./app/scripts/live_walk/lifecycle.mjs", "live_walk/lifecycle.mjs", "lifecycle.mjs"):
            p = job_spec("n", "/Workspace/x", "https://app", given, [])["tasks"][0]["spark_python_task"]["parameters"]
            self.assertEqual(p[1], "lifecycle.mjs", given)

    # must keep: without --classic the walk stays on serverless (environment version 4) with no cluster.
    def test_default_walk_stays_serverless(self):
        spec = job_spec("n", "/Workspace/x", "https://app", "s.mjs", [])
        self.assertEqual(spec["environments"][0]["spec"]["client"], "4")
        self.assertNotIn("new_cluster", spec["tasks"][0])


if __name__ == "__main__":
    unittest.main()
