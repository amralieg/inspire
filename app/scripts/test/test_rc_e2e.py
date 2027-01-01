import base64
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

    def test_req1540_walk_is_given_the_use_case_id_with_its_title(self):
        script, extra = rc_e2e.WALKS["REQ-1540"]
        self.assertEqual(script, "walk1540.mjs")
        self.assertEqual(extra[extra.index("--uc-id") + 1], "{uc_id}")
        self.assertEqual(extra[extra.index("--uc") + 1], "{uc}")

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
        self.assertEqual(covered - {"E2E", "E2E-MATCH"}, set(rc_e2e.scope_rows()))
        self.assertIn("E2E", {s["row"] for s in walks})
        self.assertEqual({s["profile"] for s in steps}, {"my-aws", "my-gcp", "my-uae", "my-adp"})
        self.assertEqual({s["kind"] for s in steps}, {"build", "install", "health", "walk"})

    def test_both_wizard_paths_are_walked_on_every_profile(self):
        walks = [s for s in rc_e2e.plan("v1.6.3-rc.4", {}) if s["kind"] == "walk"]
        for p in rc_e2e.PROFILES:
            argv = {s["row"]: s["argv"] for s in walks if s["profile"] == p}
            self.assertIn("E2E", argv, p)
            self.assertIn("E2E-MATCH", argv, p)
            self.assertIn("--path", argv["E2E-MATCH"], p)
            self.assertEqual(argv["E2E-MATCH"][argv["E2E-MATCH"].index("--path") + 1], "match", p)
            self.assertNotIn("--path", argv["E2E"], p)
        src = (HERE / "live_walk" / "journey.mjs").read_text()
        self.assertIn("a.path === 'match'", src)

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
            line = [l for l in walk if r in l][0]
            self.assertEqual([k for k in __import__("re").findall(r"\{(\w+)\}", line) if k not in rc_e2e.RUNTIME], [], line)

    def sql_runner(self, probes, listed=True, fail=()):
        import types
        calls, left = [], list(probes)
        def runner(argv, **kw):
            if "apps" in argv:
                return types.SimpleNamespace(returncode=0, stdout=json.dumps({"service_principal_client_id": "sp-1"}), stderr="")
            if "secrets" in argv:
                return types.SimpleNamespace(returncode=0, stdout=json.dumps({"value": base64.b64encode(b"walk-1").decode()}), stderr="")
            sql = json.loads(argv[-1])["statement"]
            calls.append(sql)
            if sql.startswith("select 1"):
                code = left.pop(0)
                st = {"state": "SUCCEEDED"} if code is None else {"state": "FAILED", "error": {"error_code": "BAD_REQUEST", "message": code}}
                out = {"status": st}
            elif sql.startswith("show tables"):
                out = {"status": {"state": "SUCCEEDED"}, "result": {"data_array": [["rc_e2e_unreadable", "t", "false"]] if listed else []}}
            else:
                out = {"status": {"state": "FAILED" if any(f in sql for f in fail) else "SUCCEEDED"}}
            return types.SimpleNamespace(returncode=0, stdout=json.dumps(out), stderr="")
        return calls, runner

    VALS = {"warehouse": "w", "unreadable": "c.rc_e2e_unreadable.t"}
    DENY = "[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table 'c.rc_e2e_unreadable.t'."

    def test_fixture_not_found_is_created_owned_by_the_app_identity_and_verified(self):
        calls, runner = self.sql_runner(["[TABLE_OR_VIEW_NOT_FOUND] The table `c`.`rc_e2e_unreadable`.`t` cannot be found.", self.DENY])
        self.assertTrue(rc_e2e.make_fixture("p", self.VALS, "inspire-rc11", runner))
        self.assertIn("create or replace table `c`.`rc_e2e_unreadable`.`t` (id int)", calls)
        self.assertIn("alter table `c`.`rc_e2e_unreadable`.`t` set owner to `sp-1`", calls)
        self.assertFalse(any("alter schema" in c for c in calls))
        self.assertEqual(calls[-1], "show tables in `c`.`rc_e2e_unreadable`")

    def test_fixture_lets_the_walk_principal_browse_the_catalog_so_the_unreadable_table_is_listed_not_hidden(self):
        for denials in ([self.DENY, self.DENY], ["[TABLE_OR_VIEW_NOT_FOUND] gone", self.DENY]):
            calls, runner = self.sql_runner(denials)
            self.assertTrue(rc_e2e.make_fixture("p", self.VALS, "a", runner))
            self.assertIn("grant browse on catalog `c` to `walk-1`", calls)
            self.assertLess(calls.index("grant browse on catalog `c` to `walk-1`"), calls.index("show tables in `c`.`rc_e2e_unreadable`"))

    def test_fixture_rerun_skips_setup_when_the_probe_is_a_permission_denial(self):
        calls, runner = self.sql_runner([self.DENY, self.DENY])
        self.assertTrue(rc_e2e.make_fixture("p", self.VALS, "a", runner))
        self.assertFalse(any("create" in c for c in calls))

    def test_fixture_probe_with_another_error_raises(self):
        for code in ("[WAREHOUSE_NOT_RUNNING] warehouse stopped", ""):
            calls, runner = self.sql_runner([code])
            with self.assertRaises(RuntimeError):
                rc_e2e.make_fixture("p", self.VALS, "a", runner)
            self.assertFalse(any("create" in c for c in calls))

    def test_fixture_post_check_failing_raises_with_the_reason(self):
        _, runner = self.sql_runner([None, None])
        with self.assertRaisesRegex(RuntimeError, "still readable"):
            rc_e2e.make_fixture("p", self.VALS, "a", runner)
        _, runner = self.sql_runner([self.DENY, self.DENY], listed=False)
        with self.assertRaisesRegex(RuntimeError, "not listed"):
            rc_e2e.make_fixture("p", self.VALS, "a", runner)
        _, runner = self.sql_runner([None], fail=("set owner",))
        with self.assertRaises(RuntimeError):
            rc_e2e.make_fixture("p", self.VALS, "a", runner)

    def test_fixture_identifiers_escape_backticks(self):
        self.assertEqual(rc_e2e.quoted("a`b.s.t"), "`a``b`.`s`.`t`")

    def test_app_sp_gets_exactly_use_catalog_use_schema_and_select_on_the_walk_tables(self):
        calls, runner = self.sql_runner([])
        vals = {"warehouse": "w", "tables": "k.s.orders, k.s.items,k.s2.x,bad"}
        sqls = rc_e2e.grant_walk_tables("p", vals, "inspire-rc11", runner)
        self.assertEqual(calls, sqls)
        self.assertEqual(sqls, ["grant use catalog on catalog `k` to `sp-1`", "grant use schema on schema `k`.`s` to `sp-1`", "grant use schema on schema `k`.`s2` to `sp-1`",
                                "grant select on table `k`.`s`.`orders` to `sp-1`", "grant select on table `k`.`s`.`items` to `sp-1`", "grant select on table `k`.`s2`.`x` to `sp-1`"])
        self.assertFalse(any("revoke" in c or "all privileges" in c for c in calls))
        self.assertEqual(rc_e2e.grant_walk_tables("p", {"warehouse": "w"}, "a", runner), [])
        _, runner = self.sql_runner([], fail=("grant select",))
        with self.assertRaises(RuntimeError):
            rc_e2e.grant_walk_tables("p", vals, "a", runner)

    def test_docs_walk_gets_the_app_sp_and_runs_after_it_on_its_profile(self):
        self.assertEqual(rc_e2e.WALKS["REQ-1601"][1][-2:], ["--app-sp", "{app_sp}"])
        self.assertEqual(rc_e2e.fill(rc_e2e.WALKS["REQ-1601"][1], {"session": "9"}), ["--session", "9"])
        self.assertEqual(rc_e2e.fill(rc_e2e.WALKS["REQ-1601"][1], {"session": "9", "app_sp": "sp"}), ["--session", "9", "--app-sp", "sp"])
        walks = {s["row"]: s["profile"] for s in rc_e2e.plan("v1.6.3-rc.4", {}) if s["kind"] == "walk"}
        for later, first in rc_e2e.AFTER.items():
            self.assertEqual(walks[later], walks[first])

    def test_docs_walk_derives_the_run_folder_to_grant_from_the_app(self):
        js = ("import { resolveFromApp } from %s;"
              "process.env.WALK_APP = 'http://x'; process.env.WALK_TOKEN = 't';"
              "globalThis.fetch = async (u) => ({ ok: true, json: async () => (String(u).includes('/api/inspire/results') ? { generation_path: '/Workspace/Users/u/inspire_output/run' } : {}) });"
              "const a = await resolveFromApp({ session: '5', 'app-sp': 'sp' }, ['session', 'grant-folder']);"
              "console.log(a['grant-folder']);") % json.dumps((HERE / "live_walk" / "rowwalk.mjs").as_uri())
        out = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True)
        self.assertEqual(out.stdout.strip(), "/Workspace/Users/u/inspire_output/run", out.stderr)

    def test_walk_principal_gets_the_same_grants_on_the_walk_tables_only(self):
        calls, runner = self.sql_runner([])
        vals = {"warehouse": "w", "tables": "k.s.orders,k.s.items"}
        sqls = rc_e2e.grant_walk_tables("p", vals, "inspire-rc11", runner, walker=True)
        self.assertEqual(sqls, ["grant use catalog on catalog `k` to `walk-1`", "grant use schema on schema `k`.`s` to `walk-1`",
                                "grant select on table `k`.`s`.`orders` to `walk-1`", "grant select on table `k`.`s`.`items` to `walk-1`"])
        self.assertEqual(calls, sqls)

    def test_docs_walk_gets_the_app_sp_and_runs_after_it_on_its_profile(self):
        self.assertEqual(rc_e2e.WALKS["REQ-1601"][1][-2:], ["--app-sp", "{app_sp}"])
        self.assertEqual(rc_e2e.fill(rc_e2e.WALKS["REQ-1601"][1], {"session": "9"}), ["--session", "9"])
        self.assertEqual(rc_e2e.fill(rc_e2e.WALKS["REQ-1601"][1], {"session": "9", "app_sp": "sp"}), ["--session", "9", "--app-sp", "sp"])
        walks = {s["row"]: s["profile"] for s in rc_e2e.plan("v1.6.3-rc.4", {}) if s["kind"] == "walk"}
        for later, first in rc_e2e.AFTER.items():
            self.assertEqual(walks[later], walks[first])

    def test_docs_walk_derives_the_run_folder_to_grant_from_the_app(self):
        js = ("import { resolveFromApp } from %s;"
              "process.env.WALK_APP = 'http://x'; process.env.WALK_TOKEN = 't';"
              "globalThis.fetch = async (u) => ({ ok: true, json: async () => (String(u).includes('/api/inspire/results') ? { generation_path: '/Workspace/Users/u/inspire_output/run' } : {}) });"
              "const a = await resolveFromApp({ session: '5', 'app-sp': 'sp' }, ['session', 'grant-folder']);"
              "console.log(a['grant-folder']);") % json.dumps((HERE / "live_walk" / "rowwalk.mjs").as_uri())
        out = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True)
        self.assertEqual(out.stdout.strip(), "/Workspace/Users/u/inspire_output/run", out.stderr)

    def test_req330_passes_its_use_case_id(self):
        self.assertEqual(rc_e2e.WALKS["REQ-330"][1][:2], ["--uc-id", "{uc_id}"])

    def test_pdf_lookup_searches_the_docs_subfolder(self):
        js = ("import { findPdf } from %s;"
              "const tree = { '/g': [{ path: '/g/a', is_directory: true }, { path: '/g/docs', is_directory: true }], '/g/a': [], '/g/docs': [{ path: '/g/docs/x', is_directory: true }, { path: '/g/docs/r.pdf', name: 'r.pdf' }] };"
              "const seen = []; const p = await findPdf('/g', async (d) => { seen.push(d); return { files: tree[d] || [{ path: d + '/n', is_directory: true }] }; });"
              "const deep = []; await findPdf('/z', async (d) => { deep.push(d); return { files: [{ path: d + '/n', is_directory: true }] }; });"
              "console.log(JSON.stringify([p, seen, deep.length]));") % json.dumps((HERE / "live_walk" / "rowwalk.mjs").as_uri())
        out = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True)
        self.assertEqual(json.loads(out.stdout or "null"), ["/g/docs/r.pdf", ["/g", "/g/docs"], 4], out.stderr)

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

    def test_store_session_is_one_this_app_created_not_the_shared_stores_older_session(self):
        import types, json
        seen = []
        def runner(argv, **kw):
            seen.append(argv)
            if "apps" in argv:
                return types.SimpleNamespace(returncode=0, stdout=json.dumps({"create_time": "2026-12-31T17:35:41Z"}))
            return types.SimpleNamespace(returncode=0, stdout=json.dumps({"result": {"data_array": [["9", "T", "U1"]]}}))
        rc_e2e.resolve_store("p", {"warehouse": "w", "database": "c._inspire", "app": "a"}, runner=runner)
        self.assertIn("s.create_at >= timestamp'2026-12-31 17:35:41'", seen[-1][-1])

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

    def test_walks_that_read_the_built_session_run_on_the_profile_of_the_build_walk(self):
        for cfg in ({}, {"my-aws": {"nm_scope": "s"}}):
            rows = {s["row"]: s["profile"] for s in rc_e2e.plan("v1.6.3-rc.5", cfg) if s["kind"] == "walk"}
            for r, dep in rc_e2e.AFTER.items():
                self.assertEqual(rows[r], rows[dep], r)
        self.assertEqual(set(rc_e2e.AFTER), {"REQ-067", "REQ-1549", "REQ-1558", "REQ-1537"})
        self.assertEqual(set(rc_e2e.AFTER.values()), {"REQ-199", "REQ-1601"})

    def test_rows_that_read_a_sample_data_run_get_the_run_id_of_their_own_profile(self):
        steps = rc_e2e.plan("v1.6.3-rc.5", {"my-gcp": {"nm_scope": "s", "demo_run": "77"}})
        for s in steps:
            if s["row"] in ("REQ-1591", "REQ-1572"):
                argv = rc_e2e.fill(s["argv"], rc_e2e.step_values(s, {"my-gcp": {"nm_scope": "s", "demo_run": "77"}}, "a"))
                self.assertEqual(argv[argv.index("--demo-run") + 1], "77")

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

    def run_main(self, runner, grant=None, fixture=None):
        import tempfile
        from unittest import mock
        out = pathlib.Path(tempfile.mkdtemp())
        cfg = pathlib.Path(tempfile.mkdtemp()) / "c.json"
        cfg.write_text(json.dumps({"all": {"user": "u", "warehouse": "w", "catalog": "c", "database": "d", "app_url": "http://a", "session": "s", "use_case": "uc"}}))
        with mock.patch.object(rc_e2e, "STORE_WAIT", 0), mock.patch.object(rc_e2e, "grant_walk_tables", grant or (lambda *a, **k: [])), mock.patch.object(rc_e2e, "store_for", lambda *a, **k: {"app_session": True}), mock.patch.object(rc_e2e, "app_sp", lambda *a, **k: "sp"), mock.patch.object(rc_e2e, "make_fixture", fixture or (lambda *a, **k: True)), mock.patch.object(rc_e2e, "fixture_wanted", lambda v: bool(fixture)):
            rc = rc_e2e.main(["--tag", "v1.6.3-rc.4", "--release", "rel", "--out", str(out), "--config", str(cfg), "--jobs", "4"], runner=runner)
        return rc, [l.split("\t") for l in (out / "table.tsv").read_text().splitlines()] if (out / "table.tsv").exists() else None

    def test_grant_failure_fails_that_profiles_walks_and_still_writes_the_table(self):
        import types
        bad = rc_e2e.PROFILES[0]
        def grant(p, v, app, runner=None, walker=False):
            if p == bad:
                raise RuntimeError("secret inspire_walk/client_id missing")
            return []
        def runner(argv, **kw):
            return types.SimpleNamespace(returncode=0, stdout="ok", stderr="")
        rc, table = self.run_main(runner, grant)
        self.assertEqual(rc, 1)
        walks = [t for t in table if t[0] == "walk"]
        self.assertTrue([t for t in walks if t[1] == bad])
        self.assertTrue(all(t[3].startswith("FAIL grant: secret") for t in walks if t[1] == bad))
        self.assertTrue([t for t in walks if t[1] != bad and t[3] == "PASS"])

    def test_every_profile_is_granted_then_sampled_before_its_first_walk_and_a_failed_step_is_never_walked(self):
        import types, threading
        from unittest import mock
        bad = rc_e2e.PROFILES[1]
        lock, events = threading.Lock(), []
        def log(*e):
            with lock:
                events.append(e)
        def grant(p, v, app, runner=None, walker=False):
            log("grant", p, walker)
            return []
        def fixture(p, v, app, runner=None):
            log("sample", p)
            if p == bad:
                raise RuntimeError("sample data refused")
        def runner(argv, **kw):
            text = " ".join(map(str, argv))
            if "submit_walk.py" in text and "hz14probe.mjs" not in text:
                log("walk", argv[argv.index("--profile") + 1])
            return types.SimpleNamespace(returncode=0, stdout="ok", stderr="")
        rc, table = self.run_main(runner, grant, fixture)
        self.assertEqual(rc, 1)
        for p in rc_e2e.PROFILES:
            mine = [e for e in events if e[1] == p]
            self.assertIn(("grant", p, False), mine)
            self.assertIn(("grant", p, True), mine)
            self.assertIn(("sample", p), mine)
            first = next((i for i, e in enumerate(mine) if e[0] == "walk"), None)
            if p == bad:
                self.assertIsNone(first)
            else:
                self.assertTrue(all(e in mine[:first] for e in (("grant", p, False), ("grant", p, True), ("sample", p))))
        walks = [t for t in table if t[0] == "walk" and t[1] == bad]
        self.assertTrue(walks)
        self.assertTrue(all(t[3].startswith("FAIL") for t in walks))

    def test_an_empty_store_runs_discovery_first_and_the_session_walks_get_the_discovered_session(self):
        import types, threading
        from unittest import mock
        lock, events, found = threading.Lock(), [], set()
        def runner(argv, **kw):
            text = " ".join(map(str, argv))
            if "submit_walk.py" in text and "hz14probe" not in text:
                p = argv[argv.index("--profile") + 1]
                with lock:
                    events.append((p, "discover" if "--phase start" in text else ("session" if "--session SID" in text else "none"), text))
                    if "--phase start" in text:
                        found.add(p)
            return types.SimpleNamespace(returncode=0, stdout="ok", stderr="")
        def store(p, v, runner=None):
            return {"session": "SID", "uc": "UC", "uc_id": "U1"} if p in found else {"app_session": True}
        import tempfile
        out = pathlib.Path(tempfile.mkdtemp())
        cfg = pathlib.Path(tempfile.mkdtemp()) / "c.json"
        cfg.write_text(json.dumps({"all": {"user": "u", "warehouse": "w", "catalog": "c", "database": "d", "app_url": "http://a"}}))
        with mock.patch.object(rc_e2e, "STORE_WAIT", 0), mock.patch.object(rc_e2e, "grant_walk_tables", lambda *a, **k: []), mock.patch.object(rc_e2e, "store_for", store), mock.patch.object(rc_e2e, "app_sp", lambda *a, **k: "sp"), mock.patch.object(rc_e2e, "make_fixture", lambda *a, **k: True), mock.patch.object(rc_e2e, "fixture_wanted", lambda v: False):
            rc_e2e.main(["--tag", "v1.6.3-rc.4", "--release", "rel", "--out", str(out), "--config", str(cfg), "--jobs", "4"], runner=runner)
        for p in rc_e2e.PROFILES:
            mine = [k for q, k, _ in events if q == p]
            self.assertIn("discover", mine)
            self.assertEqual([k for k in mine[:mine.index("discover")] if k != "none"], [], p)
        self.assertTrue([e for e in events if e[1] == "session" and "journey.mjs" in e[2] and "--phase review" in e[2]])
        self.assertEqual([e for e in events if e[1] == "none" and "--phase review" in e[2]], [])

    def test_after_walks_are_submitted_only_after_req_199_finishes_on_their_profile(self):
        import types, threading, time
        lock, events = threading.Lock(), []
        def runner(argv, **kw):
            text = " ".join(map(str, argv))
            if "mvp_build.mjs" in text and "req199" in text:
                time.sleep(0.4)
                with lock:
                    events.append(("end199", text))
            elif any(f in text for f in ("req067", "req1549", "req1558")) and not any(k in text for k in ("install", "health")):
                with lock:
                    events.append(("after", text))
            return types.SimpleNamespace(returncode=0, stdout="ok", stderr="")
        rc, table = self.run_main(runner)
        kinds = [k for k, _ in events]
        self.assertIn("after", kinds)
        self.assertIn("end199", kinds)
        self.assertLess(max(i for i, k in enumerate(kinds) if k == "end199"), kinds.index("after"))

    def test_req_199_failing_still_yields_a_row_for_each_dependent_walk(self):
        import types
        def runner(argv, **kw):
            text = " ".join(map(str, argv))
            return types.SimpleNamespace(returncode=1 if "req199" in text else 0, stdout="", stderr="")
        rc, table = self.run_main(runner)
        self.assertEqual(rc, 1)
        rows = {(t[1], t[2]) for t in table if t[0] == "walk"}
        for dep in rc_e2e.AFTER:
            self.assertTrue([r for r in rows if r[1] == dep], dep)
        self.assertTrue([t for t in table if t[2] == "REQ-199" and t[3] == "FAIL"])

    def test_red_walk_is_not_retried_and_fails(self):
        import types, tempfile
        calls = []
        def runner(argv, **kw):
            calls.append(argv)
            return types.SimpleNamespace(returncode=1, stdout="RUN 1 FAILED", stderr="")
        _, verdict = rc_e2e.run_walk({"row": "R", "profile": "p", "argv": ["x"]}, {}, pathlib.Path(tempfile.mkdtemp()), runner=runner, sleep=lambda s: None)
        self.assertEqual((verdict, len(calls)), ("FAIL", 1))

    def test_build_uses_the_given_profile_not_the_first_one(self):
        import types
        seen = []
        def runner(argv, **kw):
            seen.append(argv)
            return types.SimpleNamespace(returncode=0, stdout='{"state": {"life_cycle_state": "TERMINATED", "result_state": "SUCCESS"}}' if argv[0] == "databricks" else "RUN 77 /ws/folder source abc\n", stderr="")
        ok, _ = rc_e2e.build("v1.6.3-rc.6", "/o/assets", "/o/release", runner=runner, profile="my-adp")
        self.assertTrue(ok)
        used = [a[a.index("--profile") + 1] for a in seen if "--profile" in a]
        self.assertEqual(set(used), {"my-adp"})
        self.assertEqual(rc_e2e.plan("v1.6.3-rc.6", {}, build_profile="my-adp")[0]["profile"], "my-adp")

    def test_mvp_build_dismisses_permission_dialog_inside_the_next_wait(self):
        src = (rc_e2e.LIVE / "mvp_build.mjs").read_text()
        wait = src[src.index("const n = dlg.getByRole('button', { name: /^Next/ })"):src.index("steps.push(at)")]
        self.assertIn("closePermission", wait)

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
