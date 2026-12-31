import importlib.util
import json
import pathlib
import subprocess
import sys
import unittest

HERE = pathlib.Path(__file__).resolve().parent.parent
SPEC = importlib.util.spec_from_file_location("rc_e2e", HERE / "rc_e2e.py")
rc_e2e = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(rc_e2e)


class RcE2e(unittest.TestCase):
    def test_every_scope_row_maps_to_a_walk(self):
        rows = rc_e2e.scope_rows()
        self.assertEqual(len(rows), 33)
        self.assertEqual([r for r in rows if r not in rc_e2e.WALKS], [])
        for r in rows:
            script, extra = rc_e2e.WALKS[r]
            self.assertTrue((HERE / "live_walk" / script).is_file(), r)

    def required_args(self, script, extra):
        import re
        src = "\n".join(l for l in (HERE / "live_walk" / script).read_text().splitlines() if not l.lstrip().startswith("//"))
        if "--row" in extra:
            row = extra[extra.index("--row") + 1]
            m = re.search(r"row\('%s',.*?\[([^\]]*)\]" % row, src)
            return set(re.findall(r"'([\w-]+)'", m.group(1))) if m else set()
        need = set(re.findall(r"--([\w-]+) required", src)) | set(re.findall(r"if \(!a\['([\w-]+)'\]\) throw", src))
        for m in re.finditer(r"needs: \[([^\]]*)\]", src):
            need |= set(re.findall(r"'([\w-]+)'", m.group(1)))
        for m in re.finditer(r"for \(const k of \[([^\]]*)\]\) if \(!a\[k\]\)", src):
            need |= set(re.findall(r"'([\w-]+)'", m.group(1)))
        return need

    def test_every_walk_argv_supplies_the_args_its_script_requires(self):
        for row, (script, extra) in rc_e2e.WALKS.items():
            if row == "REQ-1539" or rc_e2e.WALKS[row] == rc_e2e.FULL_E2E:
                continue
            flags = {x[2:] for x in extra if x.startswith("--")}
            self.assertEqual(sorted(self.required_args(script, extra) - flags), [], row)

    def test_required_args_never_hold_a_literal_value(self):
        for row, (script, extra) in rc_e2e.WALKS.items():
            for i, x in enumerate(extra):
                if x.startswith("--") and i + 1 < len(extra) and not extra[i + 1].startswith("--"):
                    v = extra[i + 1]
                    self.assertTrue(v.startswith("{") or v in (row, "build", "rebuild", "start", "review", "hz14"), (row, x, v))

    def test_wizard_drawer_and_vibe_text_box_rows_are_walked_by_mvp_build(self):
        rows = rc_e2e.scope_rows()
        for r, phase in (("REQ-1640", "build"), ("REQ-1635", "rebuild")):
            self.assertIn(r, rows)
            script, extra = rc_e2e.WALKS[r]
            self.assertEqual(script, "mvp_build.mjs")
            self.assertEqual(extra[extra.index("--phase") + 1], phase)

    def test_plan_covers_rows_and_spreads_profiles_never_logfood(self):
        steps = rc_e2e.plan("v1.6.3-rc.4", {})
        walks = [s for s in steps if s["kind"] == "walk"]
        covered = {s["row"] for s in walks} | {r for r in rc_e2e.scope_rows() if rc_e2e.WALKS[r] == rc_e2e.FULL_E2E}
        self.assertEqual(covered - {"E2E"}, set(rc_e2e.scope_rows()))
        self.assertIn("E2E", {s["row"] for s in walks})
        self.assertEqual({s["profile"] for s in steps}, {"my-aws", "my-gcp", "my-uae", "my-adp"})
        self.assertEqual({s["kind"] for s in steps}, {"build", "install", "health", "walk"})

    def test_my_adp_is_an_e2e_profile_with_install_and_health(self):
        self.assertIn("my-adp", rc_e2e.PROFILES)
        steps = rc_e2e.plan("v1.6.3-rc.4", {})
        for kind in ("install", "health"):
            self.assertIn("my-adp", {s["profile"] for s in steps if s["kind"] == kind})

    def test_dry_run_prints_and_submits_nothing(self):
        out = subprocess.run([sys.executable, str(HERE / "rc_e2e.py"), "--tag", "v1.6.3-rc.4", "--dry-run"], capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertIn("REQ-067", out.stdout)
        self.assertIn("rows covered 33/33", out.stdout)

    def test_unresolved_values_show_as_blocked_in_dry_run(self):
        import json, tempfile
        cfg = {"my-aws": {"warehouse": "w", "catalog": "c", "user": "u@x", "app_url": "https://{app}-1.example"}}
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump(cfg, f)
        out = subprocess.run([sys.executable, str(HERE / "rc_e2e.py"), "--tag", "v1.6.3-rc.5", "--dry-run", "--config", f.name], capture_output=True, text=True).stdout
        self.assertIn("BLOCKED steps ", out)
        aws_install = [l for l in out.splitlines() if l.startswith("install") and "my-aws" in l][0]
        self.assertNotIn("BLOCKED", aws_install)
        self.assertIn("https://inspire-rc5-1.example", [l for l in out.splitlines() if l.startswith("health") and "my-aws" in l][0])
        self.assertIn("BLOCKED", [l for l in out.splitlines() if l.startswith("install") and "my-gcp" in l][0])

    def test_fresh_install_config_renders_every_walk_argv_without_a_placeholder(self):
        import json, tempfile
        prof = {"warehouse": "w", "catalog": "c", "database": "c._inspire", "app_url": "https://{app}-1.example"}
        cfg = {"all": {"user": "u@x", "tables": "c.s.t", "owner": "u@x", "foreign_session": "1", "nm_scope": "s"}, **{p: dict(prof) for p in rc_e2e.PROFILES}}
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump(cfg, f)
        out = subprocess.run([sys.executable, str(HERE / "rc_e2e.py"), "--tag", "v1.6.3-rc.11", "--dry-run", "--config", f.name], capture_output=True, text=True).stdout
        self.assertIn("BLOCKED steps 0", out)
        walk = [l for l in out.splitlines() if l.startswith("walk")]
        self.assertIn("--inspire https://inspire-rc11-1.example", [l for l in walk if "REQ-226" in l][0])
        self.assertIn("--schema rc_e2e_unreadable --unreadable c.rc_e2e_unreadable.t", [l for l in walk if "REQ-1284" in l][0])
        for r in ("REQ-1538", "REQ-330"):
            self.assertNotIn("{", [l for l in walk if r in l][0])

    def test_unreadable_fixture_belongs_to_the_app_identity_in_its_own_schema_and_failure_stays_loud(self):
        import types, json
        calls = []
        def runner(argv, **kw):
            calls.append(argv[-1])
            out = {"service_principal_client_id": "sp-1"} if "apps" in argv else {"status": {"state": "SUCCEEDED"}}
            return types.SimpleNamespace(returncode=0, stdout=json.dumps(out))
        vals = {"warehouse": "w", "unreadable": "c.rc_e2e_unreadable.t"}
        self.assertTrue(rc_e2e.make_fixture("p", vals, "inspire-rc11", runner))
        self.assertTrue(any("create or replace table `c`.`rc_e2e_unreadable`.`t`" in c for c in calls))
        self.assertTrue(any("alter table `c`.`rc_e2e_unreadable`.`t` set owner to `sp-1`" in c for c in calls))
        bad = lambda argv, **kw: types.SimpleNamespace(returncode=1, stdout="denied")
        self.assertFalse(rc_e2e.make_fixture("p", vals, "inspire-rc11", bad))

    def test_fixture_rerun_skips_when_the_table_is_already_unreadable(self):
        import types, json
        calls = []
        def runner(argv, **kw):
            calls.append(argv[-1])
            out = {"service_principal_client_id": "sp-1"} if "apps" in argv else {"status": {"state": "FAILED"}}
            return types.SimpleNamespace(returncode=0, stdout=json.dumps(out))
        self.assertTrue(rc_e2e.make_fixture("p", {"warehouse": "w", "unreadable": "c.rc_e2e_unreadable.t"}, "a", runner))
        self.assertFalse(any("create" in c for c in calls))

    def test_fixture_is_only_made_for_a_derived_name(self):
        self.assertEqual(rc_e2e.fixture_name("c._inspire"), "c.rc_e2e_unreadable.t")
        base = {"warehouse": "w", "database": "c._inspire"}
        self.assertTrue(rc_e2e.fixture_wanted({**base, "unreadable": "c.rc_e2e_unreadable.t"}))
        self.assertFalse(rc_e2e.fixture_wanted({**base, "unreadable": "prod.sales.orders"}))

    def test_grouping_is_dropped_when_unset_and_kept_when_set(self):
        argv = rc_e2e.WALKS["REQ-199"][1]
        self.assertNotIn("--grouping", rc_e2e.fill(argv, {"uc": "u"}))
        self.assertEqual(rc_e2e.fill(argv, {"grouping": "g"})[-2:], ["--grouping", "g"])

    def test_session_and_use_case_resolve_from_the_store_at_run_time(self):
        import types, json
        seen = []
        def runner(argv, **kw):
            seen.append(argv)
            return types.SimpleNamespace(returncode=0, stdout=json.dumps({"result": {"data_array": [["9", "Title", "AI001UC001"]]}}))
        got = rc_e2e.resolve_store("p", {"warehouse": "w", "database": "c._inspire"}, runner=runner)
        self.assertEqual(got, {"session": "9", "uc": "Title", "uc_id": "AI001UC001"})
        self.assertIn("c._inspire.__inspire_session", seen[0][-1])
        bad = lambda argv, **kw: types.SimpleNamespace(returncode=1, stdout="denied")
        self.assertEqual(rc_e2e.resolve_store("p", {"warehouse": "w", "database": "d"}, runner=bad), {})

    def test_refused_store_read_lets_the_walk_resolve_the_session_through_the_app(self):
        import types
        bad = lambda argv, **kw: types.SimpleNamespace(returncode=1, stdout="PERMISSION_DENIED")
        got = rc_e2e.store_for("p", {"warehouse": "w", "database": "d"}, runner=bad)
        argv = rc_e2e.fill(["w.mjs", "--session", "{session}", "--uc", "{uc}"], got)
        self.assertEqual(argv, ["w.mjs"])
        self.assertEqual(rc_e2e.unresolved(argv), [])

    def test_unreadable_store_leaves_no_use_case_row_blocked(self):
        import types
        bad = lambda argv, **kw: types.SimpleNamespace(returncode=1, stdout="PERMISSION_DENIED")
        got = rc_e2e.store_for("p", {"warehouse": "w", "database": "d"}, runner=bad)
        rows = [r for r, (_, argv) in rc_e2e.WALKS.items() if any(k in a for a in argv for k in ("{uc}", "{uc_id}"))]
        self.assertIn("REQ-214", rows)
        for r in rows:
            argv = rc_e2e.fill(rc_e2e.WALKS[r][1], {**got, "grouping": "g", "database": "d", "warehouse": "w"})
            self.assertEqual(rc_e2e.unresolved(argv), [], r)
            self.assertNotIn("--uc", argv)
            self.assertNotIn("--uc-id", argv)
            self.assertNotIn("--uc-title", argv)

    def test_session_stays_required_when_nothing_resolves_it(self):
        self.assertEqual(rc_e2e.fill(["w.mjs", "--session", "{session}"], {}), ["w.mjs", "--session", "{session}"])

    def test_runtime_keys_block_only_without_a_store_to_read(self):
        argv = ["x", "{session}", "{uc}", "{tables}"]
        self.assertEqual(rc_e2e.unresolved(argv, {"warehouse": "w", "database": "d"}, True), ["tables"])
        self.assertEqual(rc_e2e.unresolved(argv, {"warehouse": "w"}, True), ["session", "tables", "uc"])

    def test_non_manager_rows_land_on_a_profile_that_has_the_scope(self):
        steps = rc_e2e.plan("v1.6.3-rc.5", {"my-gcp": {"nm_scope": "s"}})
        rows = {s["row"]: s["profile"] for s in steps if s["kind"] == "walk"}
        self.assertEqual((rows["REQ-1591"], rows["REQ-1572"]), ("my-gcp", "my-gcp"))

    def test_walks_count_every_profile_toward_the_live_cap(self):
        argv = rc_e2e.walk_argv("my-aws", "inspire-rc5", "x.mjs", [])
        self.assertEqual([argv[i + 1] for i, t in enumerate(argv) if t == "--also-profile"], ["my-gcp", "my-uae", "my-adp"])

    def test_walk_queues_while_the_live_cap_refuses(self):
        import types, tempfile
        calls, naps = [], []
        def runner(argv, **kw):
            calls.append(argv)
            return types.SimpleNamespace(returncode=1 if len(calls) < 3 else 0, stdout="", stderr="6 live walks are running, the cap is 6: wait")
        step = {"row": "R", "profile": "my-aws", "argv": ["x"]}
        _, verdict = rc_e2e.run_walk(step, {}, pathlib.Path(tempfile.mkdtemp()), runner=runner, sleep=naps.append)
        self.assertEqual((verdict, len(calls), len(naps)), ("PASS", 3, 2))

    def test_install_and_health_logs_are_kept_per_profile_and_failed_install_skips_health(self):
        import types, tempfile
        out = pathlib.Path(tempfile.mkdtemp())
        cfg = pathlib.Path(tempfile.mkdtemp()) / "c.json"
        cfg.write_text(json.dumps({"all": {"user": "u", "warehouse": "w", "catalog": "c", "database": "d", "app_url": "http://a"}}))
        bad = rc_e2e.PROFILES[0]
        ran = []
        def runner(argv, **kw):
            ran.append(argv)
            if "--release" in argv and bad in argv:
                return types.SimpleNamespace(returncode=1, stdout="", stderr="INSTALL BOOM")
            return types.SimpleNamespace(returncode=0, stdout="ok", stderr="")
        rc = rc_e2e.main(["--tag", "v1.6.3-rc.4", "--release", "rel", "--out", str(out), "--config", str(cfg)], runner=runner)
        self.assertEqual(rc, 1)
        self.assertIn("INSTALL BOOM", (out / f"install_{bad}.log").read_text())
        self.assertFalse((out / f"health_{bad}.log").exists())
        for p in rc_e2e.PROFILES[1:]:
            self.assertTrue((out / f"install_{p}.log").exists())
            self.assertTrue((out / f"health_{p}.log").exists())

    def test_red_walk_is_not_retried_and_fails(self):
        import types, tempfile
        calls = []
        def runner(argv, **kw):
            calls.append(argv)
            return types.SimpleNamespace(returncode=1, stdout="RUN 1 FAILED", stderr="")
        _, verdict = rc_e2e.run_walk({"row": "R", "profile": "p", "argv": ["x"]}, {}, pathlib.Path(tempfile.mkdtemp()), runner=runner, sleep=lambda s: None)
        self.assertEqual((verdict, len(calls)), ("FAIL", 1))

    def test_build_runs_submit_fetch_release_from_the_tag(self):
        import types
        seen = []
        def runner(argv, **kw):
            if argv[0] == "databricks":
                return types.SimpleNamespace(returncode=0, stdout='{"state": {"life_cycle_state": "TERMINATED", "result_state": "SUCCESS"}}', stderr="")
            seen.append((argv, kw["env"].get("SKIP_BUILD")))
            return types.SimpleNamespace(returncode=0, stdout="RUN 77 /ws/folder source abc\n", stderr="")
        ok, _ = rc_e2e.build("v1.6.3-rc.5", "/o/assets", "/o/release", runner=runner)
        self.assertTrue(ok)
        self.assertEqual([seen[0][0][2], seen[1][0][2]], ["submit", "fetch"])
        self.assertEqual(seen[2][0][1], "app/installer/release.py")
        self.assertIn("v1.6.3-rc.5", seen[0][0])
        self.assertEqual(seen[1][0][seen[1][0].index("--run") + 1], "77")
        self.assertEqual(seen[1][0][seen[1][0].index("--folder") + 1], "/ws/folder")
        self.assertEqual(seen[2][1], "1")
        self.assertIn("/o/release", seen[2][0])

    def _wait_runner(self, states, seen):
        import types
        polls = iter(states)
        def runner(argv, **kw):
            if argv[0] == "databricks":
                life, result = next(polls)
                return types.SimpleNamespace(returncode=0, stdout=json.dumps({"state": {"life_cycle_state": life, "result_state": result}}), stderr="")
            seen.append(argv[2])
            return types.SimpleNamespace(returncode=0, stdout="RUN 77 /ws/folder source abc\n", stderr="")
        return runner

    def test_build_waits_for_the_asset_run_before_fetch(self):
        seen, naps = [], []
        runner = self._wait_runner([("RUNNING", None), ("RUNNING", None), ("TERMINATED", "SUCCESS")], seen)
        ok, _ = rc_e2e.build("v1.6.3-rc.5", "/o/assets", "/o/release", runner=runner, sleep=naps.append)
        self.assertTrue(ok)
        self.assertEqual(naps, [60, 60])
        self.assertEqual(seen[:2], ["submit", "fetch"])

    def test_build_fails_naming_a_terminal_state_other_than_success(self):
        seen = []
        runner = self._wait_runner([("RUNNING", None), ("TERMINATED", "FAILED")], seen)
        ok, why = rc_e2e.build("v1.6.3-rc.5", "/o/assets", "/o/release", runner=runner, sleep=lambda s: None)
        self.assertFalse(ok)
        self.assertIn("FAILED", why)
        self.assertEqual(seen, ["submit"])


if __name__ == "__main__":
    unittest.main()
