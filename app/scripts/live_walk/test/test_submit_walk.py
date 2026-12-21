import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from submit_walk import job_spec, grant_body, walk_extra, CLASSIC_MAX_WORKERS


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

    # REQ-101 (wk07r2): the script was given as scripts/live_walk/walkwk07.mjs; the task runs "$W/pw/$SCRIPT" where only bare file names are copied,
    # so two runs died with MODULE_NOT_FOUND after a 90 s setup; the submit refuses a path.
    def test_walk_script_must_be_a_bare_file_name(self):
        with self.assertRaises(ValueError):
            job_spec("n", "/Workspace/x", "https://app", "scripts/live_walk/walkwk07.mjs", [])
        job_spec("n", "/Workspace/x", "https://app", "walkwk07.mjs", [])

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
    def test_walk_gets_the_app_sp_the_submitter_grants(self):
        self.assertEqual(walk_extra(["--tables", "a"], "sp1"), ["--tables", "a", "--app-sp", "sp1"])
        self.assertEqual(walk_extra(["--app-sp", "x"], "sp1"), ["--app-sp", "x"])
        self.assertEqual(walk_extra(["--tables", "a"], None), ["--tables", "a"])

    def test_submitter_grants_the_app_sp_manage_on_the_results_folder(self):
        self.assertEqual(grant_body("sp1"), {"access_control_list": [{"service_principal_name": "sp1", "permission_level": "CAN_MANAGE"}]})

    # REQ-515 (run 615658122329238): walk_job.py ran under a notebook wrapper and died with NameError on __file__ before any step.
    def test_walk_job_does_not_use_dunder_file(self):
        here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.assertNotIn("__file__", open(os.path.join(here, "walk_job.py")).read())


class FakeWorkspace:
    """A workspace with Apps and jobs; api(method, path, body) is the injected REST call and records every delete."""
    def __init__(self, apps=(), jobs=()):
        self.apps = {n: c for n, c in apps}
        self.jobs = {str(i): c for i, c in jobs}
        self.deletes = []

    def __call__(self, method, path, body=None):
        if method == "GET" and path.startswith("/api/2.0/apps"):
            return {"apps": [{"name": n, "creator": c} for n, c in self.apps.items()]}
        if method == "GET" and path.startswith("/api/2.1/jobs/list"):
            return {"jobs": [{"job_id": int(i), "creator_user_name": c} for i, c in self.jobs.items()]}
        if method == "GET":
            return {}
        self.deletes.append((method, path, body))
        if path.startswith("/api/2.0/apps/"):
            self.apps.pop(path.rsplit("/", 1)[1])
        if path == "/api/2.1/jobs/delete":
            self.jobs.pop(str(body["job_id"]))
        return {}


class WalkTeardown(unittest.TestCase):
    # REQ-1560: 199 leftover test Apps were deleted by hand because a walk that threw midway never tore down what it created.
    def test_a_walk_that_raises_after_creating_an_app_still_deletes_it_and_its_job(self):
        from walk_teardown import run_with_teardown
        ws = FakeWorkspace(apps=[("inspire-ai", "me"), ("inspire-ai-2", "walk-sp")], jobs=[(1, "me")])

        def walk():
            ws.apps["inspire-uc-x"] = "walk-sp"
            ws.apps["inspire-uc-x-2"] = "walk-sp"  # a numbered copy
            ws.jobs["7"] = "walk-sp"
            raise RuntimeError("walk died midway")
        with self.assertRaises(RuntimeError):
            run_with_teardown(walk, ws, principal="walk-sp", log=lambda m: None)
        self.assertEqual(sorted(ws.apps), ["inspire-ai", "inspire-ai-2"])
        self.assertEqual(sorted(ws.jobs), ["1"])
        self.assertIn(("DELETE", "/api/2.0/apps/inspire-uc-x-2", None), ws.deletes)

    # must keep: a release App created during the walk by someone else, and an asset of another principal, are never deleted.
    def test_teardown_keeps_protected_apps_and_other_principals_assets(self):
        from walk_teardown import run_with_teardown
        ws = FakeWorkspace()

        def walk():
            ws.apps["inspire-ai-new"] = "walk-sp"
            ws.apps["inspire-other"] = "someone-else"
            ws.jobs["9"] = "someone-else"
        run_with_teardown(walk, ws, principal="walk-sp", log=lambda m: None)
        self.assertEqual(sorted(ws.apps), ["inspire-ai-new", "inspire-other"])
        self.assertEqual(sorted(ws.jobs), ["9"])

    def test_walk_job_runs_the_walk_through_the_teardown(self):
        here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.assertIn("run_with_teardown(", open(os.path.join(here, "walk_job.py")).read())


if __name__ == "__main__":
    unittest.main()
