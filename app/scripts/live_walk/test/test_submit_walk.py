import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_token import split_scope
from walk_proxy import GrantLedger, host_policy
from submit_walk import walk_folder, over_cap, MAX_LIVE_WALKS, job_spec, grant_body, app_grant_body, walk_extra, app_name_of, outside_imports, CLASSIC_MAX_WORKERS, platform_failure, run_walk_bounded


class LiveWalkCap(unittest.TestCase):
    # REQ-0866 (Governor: at most 6 concurrent walks across all profiles, 14 were live): a submit past the cap is refused.
    def test_seventh_walk_across_profiles_is_refused(self):
        a = [{"run_name": f"live walk w{i}"} for i in range(4)]
        b = {"runs": [{"run_name": f"live walk x{i}"} for i in range(2)]}
        self.assertEqual(MAX_LIVE_WALKS, 6)
        self.assertIn("6 live walks are running, the cap is 6", over_cap([a, b]))

    # must keep: five walks plus other jobs, or no walks at all, still submit.
    def test_under_the_cap_and_other_jobs_do_not_block(self):
        a = [{"run_name": f"live walk w{i}"} for i in range(5)] + [{"run_name": "ci run"}] * 9
        self.assertEqual(over_cap([a, {"runs": []}, []]), "")


class JobSpec(unittest.TestCase):
    # REQ-1427: a failed walk was run again by the platform, repeating every start the first run made; a walk task never retries.
    def test_walk_task_never_retries(self):
        t = job_spec("n", "/Workspace/x", "https://app", "s.mjs", ["--row", "genie"])["tasks"][0]
        self.assertEqual(t["max_retries"], 0)
        self.assertEqual(t["spark_python_task"]["parameters"][-2:], ["--row", "genie"])

    def test_shared_scripts_folder_is_used_when_given(self):
        t = job_spec("n", "/Workspace/walk1", "https://app", "s.mjs", [], scripts="/Workspace/_scripts_1")["tasks"][0]["spark_python_task"]
        self.assertEqual(t["python_file"], "/Workspace/_scripts_1/walk_job.py")
        self.assertEqual(t["parameters"][:3], ["/Workspace/_scripts_1", "s.mjs", "/Workspace/walk1"])
        self.assertEqual(job_spec("n", "/Workspace/walk1", "https://app", "s.mjs", [])["tasks"][0]["spark_python_task"]["python_file"], "/Workspace/walk1/_scripts/walk_job.py")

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

    # REQ-515 (run 644130057920765): the walk principal needs CAN MANAGE on the App or its uninstall is refused 403.
    def test_walk_principal_gets_manage_on_the_app(self):
        self.assertEqual(app_grant_body("w1"), {"access_control_list": [{"service_principal_name": "w1", "permission_level": "CAN_MANAGE"}]})

    def test_walk_scope_names_the_secret_scope_and_is_not_passed_to_the_walk(self):
        self.assertEqual(split_scope(["--tables", "a", "--walk-scope", "s2", "--vp", "desktop"]), ("s2", ["--tables", "a", "--vp", "desktop"]))
        self.assertEqual(split_scope(["--tables", "a"]), ("inspire_walk", ["--tables", "a"]))

    def test_walk_principal_manages_the_app_named_by_its_url_when_no_app_name_is_passed(self):
        self.assertEqual(app_name_of("https://inspire-c178-walkb-8259555029405006.gcp.databricksapps.com"), "inspire-c178-walkb")
        self.assertEqual(app_name_of("https://scratch-app-12.aws.databricksapps.com/"), "scratch-app")
        self.assertEqual(app_name_of("https://scratch-app-12.aws.databricksapps.com", "given"), "given")

    # REQ-515 (run 615658122329238): walk_job.py ran under a notebook wrapper and died with NameError on __file__ before any step.
    def test_walk_job_does_not_use_dunder_file(self):
        here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.assertNotIn("__file__", open(os.path.join(here, "walk_job.py")).read())


class FakeWorkspace:
    """A workspace with every kind of asset; api(method, path, body) is the injected REST call and records every delete."""
    LISTS = {"/api/2.0/apps": ("apps", "name"), "/api/2.1/jobs/list": ("jobs", "job_id"), "/api/2.0/genie/spaces": ("spaces", "space_id"),
             "/api/2.0/lakeview/dashboards": ("dashboards", "dashboard_id"), "/api/2.0/alerts": ("results", "id")}

    def __init__(self):
        self.items = {path: {} for path in self.LISTS}
        self.deletes = []

    def add(self, path, ident, **fields):
        self.items[path][str(ident)] = {self.LISTS[path][1]: ident, **fields}

    def __call__(self, method, path, body=None):
        base = path.split("?")[0]
        if method == "GET":
            return {self.LISTS[base][0]: list(self.items[base].values())} if base in self.LISTS else {}
        self.deletes.append((method, path, body))
        for listed, (_, idf) in self.LISTS.items():
            ident = str(body["job_id"]) if body and "job_id" in body else path.rsplit("/", 1)[1]
            if ident in self.items[listed] and (path.startswith(listed.replace("/list", "")) or listed.endswith("jobs/list") and "jobs" in path):
                del self.items[listed][ident]
        return {}


WALK = "lifecycle_20261221T010000Z"
SID = "7f3a9c1e2b44"


class WalkTeardown(unittest.TestCase):
    def teardown_run(self, ws, walk):
        from walk_teardown import run_with_teardown
        try:
            run_with_teardown(walk, ws, [WALK, SID], log=lambda m: None)
        except RuntimeError:
            pass

    # REQ-1560: 199 leftover test Apps were deleted by hand because a walk that threw midway never tore down what it created.
    def test_a_walk_that_raises_after_creating_an_app_still_deletes_it_and_its_job(self):
        ws = FakeWorkspace()
        ws.add("/api/2.0/apps", "inspire-ai", description="release")

        def walk():
            ws.add("/api/2.0/apps", f"inspire-walk-{WALK}", description="")
            ws.add("/api/2.0/apps", "inspire-uc-x", description=f"use case (session {SID})")
            ws.add("/api/2.0/apps", "inspire-uc-x-2", default_source_code_path=f"/Workspace/Users/u/session_{SID}/app")  # a numbered copy
            ws.add("/api/2.1/jobs/list", 7, settings={"name": f"build {SID}"})
            raise RuntimeError("walk died midway")
        self.teardown_run(ws, walk)
        self.assertEqual(sorted(ws.items["/api/2.0/apps"]), ["inspire-ai"])
        self.assertEqual(ws.items["/api/2.1/jobs/list"], {})
        self.assertIn(("DELETE", "/api/2.0/apps/inspire-uc-x-2", None), ws.deletes)

    # must keep (fails on 8648eb1743): every walk and builder runs as the same user, so assets another walk creates during this walk's window are not
    # this walk's; they carry no marker of this walk and are never deleted.
    def test_assets_of_a_concurrent_walk_by_the_same_user_are_kept(self):
        ws = FakeWorkspace()

        def walk():
            ws.add("/api/2.0/apps", "inspire-walk-other_20261221T020000Z", description="(session 111122223333)")
            ws.add("/api/2.1/jobs/list", 9, settings={"name": "build 111122223333"})
            ws.add("/api/2.0/lakeview/dashboards", "d1", display_name="Other", parent_path="/Users/u/session_111122223333/x")
            ws.add("/api/2.0/genie/spaces", "g1", title="Other space", parent_path="/Users/u/session_111122223333/x")
            ws.add("/api/2.0/alerts", "a1", display_name="Other alert")
            ws.add("/api/2.0/lakeview/dashboards", "d2", display_name="Mine", parent_path=f"/Users/u/session_{SID}/x")
        self.teardown_run(ws, walk)
        self.assertEqual(ws.deletes, [("DELETE", "/api/2.0/lakeview/dashboards/d2", None)])
        self.assertEqual(sorted(ws.items["/api/2.0/apps"]), ["inspire-walk-other_20261221T020000Z"])
        self.assertEqual(sorted(ws.items["/api/2.1/jobs/list"]), ["9"])

    # must keep: an asset that existed before the walk is never deleted even when it names the walk; no marker means nothing is deleted.
    def test_old_assets_and_a_walk_without_markers_are_kept(self):
        from walk_teardown import run_with_teardown
        ws = FakeWorkspace()
        ws.add("/api/2.0/apps", "inspire-old", description=f"(session {SID})")

        def walk():
            ws.add("/api/2.0/apps", "inspire-new", description=f"(session {SID})")
        run_with_teardown(walk, ws, [WALK, SID], log=lambda m: None)
        self.assertEqual(sorted(ws.items["/api/2.0/apps"]), ["inspire-old"])
        ws.add("/api/2.0/apps", "inspire-z", description="x")
        before = ws.deletes[:]
        run_with_teardown(lambda: ws.add("/api/2.0/apps", "inspire-q", description="x"), ws, [], log=lambda m: None)
        self.assertEqual(ws.deletes, before)

    # REQ-1560 (rejected ac5382d76a): a short walk id (6 chars) fell under the minimum marker length, so the walk's own App was never torn down.
    def test_a_short_walk_id_tears_down_its_own_app_and_job_only(self):
        from walk_teardown import run_with_teardown, walk_markers
        ws = FakeWorkspace()

        def walk():
            ws.add("/api/2.0/apps", "inspire-walk-c127w2", description="")
            ws.add("/api/2.1/jobs/list", 5, settings={"name": "c127w2 walk"})
            ws.add("/api/2.0/apps", "inspire-walk-c127w20", description="")          # another walk whose id starts the same
            ws.add("/api/2.1/jobs/list", 6, settings={"name": "c127w20 walk"})
            ws.add("/api/2.0/apps", "inspire-walk-other", description="(session 999988887777)")
        run_with_teardown(walk, ws, walk_markers("c127w2", "/nonexistent/session_ids.txt"), log=lambda m: None)
        self.assertEqual(sorted(ws.items["/api/2.0/apps"]), ["inspire-walk-c127w20", "inspire-walk-other"])
        self.assertEqual(sorted(ws.items["/api/2.1/jobs/list"]), ["6"])

    def test_session_ids_the_walk_wrote_become_markers_at_teardown(self):
        import tempfile
        from walk_teardown import run_with_teardown, walk_markers
        ws = FakeWorkspace()
        with tempfile.TemporaryDirectory() as d:
            f = os.path.join(d, "session_ids.txt")

            def walk():
                ws.add("/api/2.0/apps", "inspire-uc-1", description="(session 424242abcdef)")
                open(f, "w").write("424242abcdef\n")
            run_with_teardown(walk, ws, walk_markers("c127w2", f), log=lambda m: None)
        self.assertEqual(ws.items["/api/2.0/apps"], {})

    def test_walk_job_runs_the_walk_through_the_teardown(self):
        here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.assertIn("run_with_teardown(", open(os.path.join(here, "walk_job.py")).read())


class OutsideImports(unittest.TestCase):
    HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

    # C134W1: walkbatch1.mjs imports ../../frontend/src/lib/tabs.js, which the job did not carry (ERR_MODULE_NOT_FOUND, run INTERNAL_ERROR).
    def test_a_walk_import_outside_the_folder_is_shipped_with_the_job(self):
        found = outside_imports(self.HERE)
        self.assertIn(os.path.join("frontend", "src", "lib", "tabs.js"), found)
        for rel in found:
            self.assertTrue(os.path.isfile(os.path.join(self.HERE, "..", "..", rel)), rel)

    # must keep: a folder whose scripts only import from their own folder ships nothing extra.
    def test_local_imports_ship_nothing(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            here = os.path.join(tmp, "a", "b"); os.makedirs(here)
            open(os.path.join(here, "w.mjs"), "w").write("import { x } from './walklib.mjs';\n")
            self.assertEqual(outside_imports(here), [])

    def test_transitive_relative_imports_are_shipped(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            here = os.path.join(tmp, "app", "scripts", "live_walk"); os.makedirs(here)
            os.makedirs(os.path.join(tmp, "app", "backend", "lib")); os.makedirs(os.path.join(tmp, "app", "shared"))
            open(os.path.join(here, "w.mjs"), "w").write("import x from '../../backend/lib/x.js';\n")
            open(os.path.join(tmp, "app", "backend", "lib", "x.js"), "w").write("const { y } = require('../../shared/y.mjs');\nconst z = require('./z');\n")
            open(os.path.join(tmp, "app", "backend", "lib", "z.js"), "w").write("module.exports = {};\n")
            open(os.path.join(tmp, "app", "shared", "y.mjs"), "w").write("export const y = 1;\n")
            self.assertEqual(outside_imports(here), [os.path.join("backend", "lib", "x.js"), os.path.join("backend", "lib", "z.js"), os.path.join("shared", "y.mjs")])

    def test_url_file_reads_outside_the_folder_are_shipped(self):
        found = outside_imports(self.HERE)
        self.assertIn("inspire_lib.py", found)
        self.assertIn(os.path.join("agent", "tests", "fixtures", "customer_jargon_terms.json"), found)

    def test_real_walks_ship_use_case_id(self):
        self.assertIn(os.path.join("shared", "useCaseId.mjs"), outside_imports(self.HERE))


class PlatformRetry(unittest.TestCase):
    def drive(self, *states):
        ids = iter(range(1, 9))
        calls = []
        def submit():
            calls.append(1)
            return next(ids)
        seen = list(states)
        out = run_walk_bounded(submit, lambda rid: seen[rid - 1], sleep=lambda s: None)
        return len(calls), out[0]

    def test_internal_error_is_resubmitted_once(self):
        bad = {"state": {"life_cycle_state": "INTERNAL_ERROR", "state_message": "Run submitted but cluster lost"}}
        ok = {"state": {"life_cycle_state": "TERMINATED", "result_state": "SUCCESS"}}
        self.assertEqual(self.drive(bad, ok), (2, 2))
        self.assertEqual(self.drive(bad, bad, ok), (2, 2))

    def test_a_walk_assertion_failure_is_never_resubmitted(self):
        red = {"state": {"life_cycle_state": "TERMINATED", "result_state": "FAILED", "state_message": "walk x red rc=1; 503 seen in a row"},
               "status": {"termination_details": {"code": "RUN_EXECUTION_ERROR", "type": "CLIENT_ERROR"}}}
        self.assertFalse(platform_failure(red))
        self.assertEqual(self.drive(red), (1, 1))

    def test_app_error_text_with_503_or_429_is_never_resubmitted(self):
        for msg in ("App returned HTTP 503 from upstream", "429 Too Many Requests from the App"):
            run = {"state": {"life_cycle_state": "TERMINATED", "result_state": "FAILED", "state_message": msg}}
            self.assertFalse(platform_failure(run))
            self.assertEqual(self.drive(run), (1, 1))
        self.assertTrue(platform_failure({"state": {"life_cycle_state": "TERMINATED", "result_state": "FAILED"}, "status": {"termination_details": {"code": "503", "type": "SERVICE_ERROR"}}}))

    def test_busy_and_cloud_failures_are_platform(self):
        self.assertTrue(platform_failure({"state": {"life_cycle_state": "TERMINATED", "result_state": "FAILED", "state_message": "HTTP 429 REQUEST_LIMIT_EXCEEDED"}}))
        self.assertTrue(platform_failure({"state": {"life_cycle_state": "TERMINATED", "result_state": "FAILED"}, "status": {"termination_details": {"type": "CLOUD_FAILURE"}}}))
        self.assertFalse(platform_failure({"state": {"life_cycle_state": "TERMINATED", "result_state": "SUCCESS"}}))


class WaitExitStatus(unittest.TestCase):
    # ISSUE-RC5-E2E: --wait printed the run state and exited 0 for a red walk, so rc_e2e.py counted every failed walk as PASS.
    def test_only_a_successful_run_exits_zero(self):
        from submit_walk import exit_status
        self.assertEqual(exit_status({"state": {"life_cycle_state": "TERMINATED", "result_state": "SUCCESS"}}), 0)
        self.assertEqual(exit_status({"state": {"life_cycle_state": "TERMINATED", "result_state": "FAILED"}}), 1)
        self.assertEqual(exit_status({"state": {"life_cycle_state": "INTERNAL_ERROR"}}), 1)
        self.assertEqual(exit_status({}), 1)


class WalkFolder(unittest.TestCase):
    def test_two_walks_of_one_name_submitted_in_the_same_second_get_their_own_folder(self):
        a, b = walk_folder("/w", "mvp_build", 1767000000), walk_folder("/w", "mvp_build", 1767000000)
        self.assertNotEqual(a, b)
        self.assertRegex(a, r"^/w/mvp_build_\d{8}T\d{6}Z_[0-9a-f]{6}$")


class FolderGrantPolicy(unittest.TestCase):
    GRANT = '{"access_control_list":[{"service_principal_name":"sp","permission_level":"CAN_MANAGE"}]}'

    def policy(self, me_level):
        class Up:
            def get(self, path):
                if path.startswith("/api/2.0/preview/scim/v2/Me"):
                    return {"userName": "walker"}
                if path.startswith("/api/2.0/permissions/directories/7"):
                    return {"access_control_list": [{"user_name": "walker", "all_permissions": [{"permission_level": me_level}]}]}
                return {}
        return host_policy(GrantLedger(Up()))

    def test_the_app_is_given_manage_on_a_folder_the_walk_identity_manages(self):
        self.assertIsNone(self.policy("CAN_MANAGE")("PATCH", "/api/2.0/permissions/directories/7", self.GRANT))

    def test_a_folder_the_walk_identity_cannot_manage_is_refused(self):
        self.assertIn("not a folder", self.policy("CAN_READ")("PATCH", "/api/2.0/permissions/directories/7", self.GRANT))

    def test_any_other_grant_is_still_refused(self):
        body = '{"access_control_list":[{"user_name":"x","permission_level":"CAN_MANAGE"}]}'
        self.assertIn("not a CAN_MANAGE grant", self.policy("CAN_MANAGE")("PATCH", "/api/2.0/permissions/directories/7", body))


if __name__ == "__main__":
    unittest.main()