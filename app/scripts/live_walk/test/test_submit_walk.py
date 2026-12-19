import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from submit_walk import job_spec, grant_body, stage_scripts, CLASSIC_MAX_WORKERS


class JobSpec(unittest.TestCase):
    # REQ-1427: a failed walk was run again by the platform, repeating every start the first run made; a walk task never retries.
    def test_walk_task_never_retries(self):
        t = job_spec("n", "/Workspace/x", "https://app", "s.mjs", ["--row", "genie"])["tasks"][0]
        self.assertEqual(t["max_retries"], 0)
        self.assertEqual(t["spark_python_task"]["parameters"][-2:], ["--row", "genie"])

    # REQ-1427 (wkx2r5): a bare App name as --app made the walker throw "Invalid URL" after a 90 s environment setup; refuse it at submit.
    def test_app_must_be_a_full_url(self):
        with self.assertRaises(ValueError):
            job_spec("n", "/Workspace/x", "inspire-c98-wkx2", "s.mjs", [])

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

    # must keep: without --classic the walk stays on serverless (environment version 4) with no cluster.
    def test_default_walk_stays_serverless(self):
        spec = job_spec("n", "/Workspace/x", "https://app", "s.mjs", [])
        self.assertEqual(spec["environments"][0]["spec"]["client"], "4")
        self.assertNotIn("new_cluster", spec["tasks"][0])

    # REQ-435: an App name instead of its URL made every walk fail at start (TypeError Invalid URL in the walker); the submit refuses it.
    def test_app_must_be_a_url(self):
        with self.assertRaises(ValueError):
            job_spec("n", "/Workspace/x", "inspire-c98-q435", "s.mjs", [])
        self.assertIn("https://app", job_spec("n", "/Workspace/x", "https://app", "s.mjs", [])["tasks"][0]["spark_python_task"]["parameters"])

    # REQ-1437: walk1437.mjs reads routes1437.txt beside it; walk_task.sh copied only *.mjs, so the walk died with ENOENT before any request.
    # Every non-.mjs file a walker reads from its own folder must be copied into the walk dir.
    def test_walk_task_copies_every_data_file_a_walker_reads(self):
        import glob, re
        here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        task = open(os.path.join(here, "walk_task.sh")).read()
        cp = re.search(r'^cp (.*) \$W/pw/\s*$', task, re.M).group(1)
        for f in glob.glob(os.path.join(here, "*.mjs")):
            for name in re.findall(r"new URL\('\./([^']+)', import\.meta\.url\)", open(f).read()):
                if name.endswith(".mjs"):
                    continue
                ext = "*" + os.path.splitext(name)[1]
                self.assertTrue(ext in cp or name in cp, f"{os.path.basename(f)} reads {name}; walk_task.sh cp is: {cp}")

    # REQ-1394 (lifecycle walk run 754266005338011): the walk principal got HTTP 403 changing permissions on the submitter's results folder; the submitter grants the App SP CAN MANAGE.
    def test_submitter_grants_the_app_sp_manage_on_the_results_folder(self):
        self.assertEqual(grant_body("sp1"), {"access_control_list": [{"service_principal_name": "sp1", "permission_level": "CAN_MANAGE"}]})

    # REQ-1378 (hw06r3 run 596760118951151): walkhw06_1378.mjs reads uiFlowProbe.js beside it, but only live_walk/ was uploaded, so the walk died before any request.
    def test_upload_carries_the_ui_flow_probe_and_the_task_copies_it(self):
        here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        staged = stage_scripts(here, tempfile.mkdtemp())
        self.assertTrue(os.path.isfile(os.path.join(staged, "uiFlowProbe.js")))
        self.assertIn('"$HERE"/*.js', open(os.path.join(here, "walk_task.sh")).read())


if __name__ == "__main__":
    unittest.main()
