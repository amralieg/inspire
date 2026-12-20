import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from owned_cleanup import owned_names, record, run


class OwnedCleanup(unittest.TestCase):
    # C93-CLEANUP-COLLISION: a sweep deleted another builder's App and the shared inspire-live-walk-sales-2 App mid-walk.
    def setUp(self):
        self.ledger = os.path.join(tempfile.mkdtemp(), "ledger.txt")
        record(self.ledger, "inspire-c94-mine")
        self.deleted, self.log = [], []

    def go(self, names, execute=True):
        return run(names, owned_names(self.ledger), self.deleted.append, execute, self.log.append)

    def test_other_builders_and_shared_walk_apps_are_refused_and_own_name_deleted(self):
        keep, refused = self.go(["inspire-c86-fixe2e01b", "inspire-live-walk-sales-2", "inspire-c94-mine"])
        self.assertEqual(self.deleted, ["inspire-c94-mine"])
        self.assertEqual([name for name, _ in refused], ["inspire-c86-fixe2e01b", "inspire-live-walk-sales-2"])
        self.assertTrue(all(why for _, why in refused))

    def test_a_shared_walk_app_is_refused_even_when_recorded(self):
        record(self.ledger, "inspire-live-walk-sales-2")
        self.go(["inspire-live-walk-sales-2"])
        self.assertEqual(self.deleted, [])

    def test_wildcards_and_prefixes_select_nothing(self):
        self.go(["inspire-c94-*", "inspire-c94", ""])
        self.assertEqual(self.deleted, [])

    def test_dry_run_lists_the_plan_and_deletes_nothing(self):
        self.go(["inspire-c94-mine", "inspire-c86-x"], execute=False)
        self.assertEqual(self.deleted, [])
        self.assertIn("  would delete inspire-c94-mine", self.log)
        self.assertTrue(any(line.startswith("  REFUSED inspire-c86-x") for line in self.log))

    def test_plan_is_printed_before_any_delete(self):
        order = []
        run(["inspire-c94-mine"], owned_names(self.ledger), lambda n: order.append("delete"), True, lambda m: order.append("log"))
        self.assertEqual(order[:2], ["log", "delete"])


if __name__ == "__main__":
    unittest.main()


class MoreKinds(unittest.TestCase):
    def test_schema_genie_dashboard_alert_use_the_same_exact_name_rules(self):
        import owned_cleanup
        self.assertEqual(sorted(owned_cleanup.DELETE_COMMANDS), ["alert", "app", "dashboard", "genie", "job", "schema"])
        ledger = os.path.join(tempfile.mkdtemp(), "l.txt")
        record(ledger, "cat.mine")
        deleted = []
        keep, refused = run(["cat.mine", "cat.other", "cat.*"], owned_names(ledger), deleted.append, True, lambda m: None)
        self.assertEqual((deleted, [n for n, _ in refused]), (["cat.mine"], ["cat.other", "cat.*"]))


class CreatedAppGuard(unittest.TestCase):
    # REQ-1479: live walks at the 100-App limit failed because failed walks left their scratch Apps behind.
    def setUp(self):
        from owned_cleanup import created_app_guard
        self.guard = created_app_guard
        self.ledger = os.path.join(tempfile.mkdtemp(), "ledger.txt")
        self.apps, self.deleted = set(), []

    def delete(self, name):
        self.deleted.append(name)
        self.apps.discard(name)

    def walk(self, name, fail, **kw):
        with self.guard(name, lambda n: n in self.apps, self.delete, self.ledger, log=lambda m: None, **kw):
            self.apps.add(name)  # the walk's install creates the App
            if fail:
                raise RuntimeError("planted walk failure")

    def test_app_created_by_a_failing_walk_is_deleted(self):
        with self.assertRaises(RuntimeError):
            self.walk("inspire-c98-mine", fail=True)
        self.assertEqual(self.deleted, ["inspire-c98-mine"])
        self.assertNotIn("inspire-c98-mine", self.apps)

    def test_preexisting_app_is_kept_even_when_the_walk_fails(self):
        self.apps.add("inspire-c98-shared")
        with self.assertRaises(RuntimeError):
            self.walk("inspire-c98-shared", fail=True)
        self.assertEqual(self.deleted, [])
        self.assertIn("inspire-c98-shared", self.apps)

    def test_created_app_is_kept_on_success_unless_asked_to_delete(self):
        self.walk("inspire-c98-ok", fail=False)
        self.assertEqual(self.deleted, [])
        self.walk("inspire-c98-ok2", fail=False, keep_on_success=False)
        self.assertEqual(self.deleted, ["inspire-c98-ok2"])

    def test_mvp_apps_are_never_deleted_even_when_created(self):
        with self.assertRaises(RuntimeError):
            self.walk("inspire-c98-mvp-1", fail=True)
        self.assertEqual(self.deleted, [])

    def test_rc_install_runs_its_install_inside_the_guard(self):
        src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "agent", "release", "rc_install.py")).read()
        self.assertIn("owned_cleanup.created_app_guard(", src)


class TeardownLedger(unittest.TestCase):
    # REQ-1534: walks left Apps, jobs, dashboards, Genie spaces and alerts behind when they failed or were killed.
    def setUp(self):
        import owned_cleanup
        self.oc = owned_cleanup
        self.ledger = os.path.join(tempfile.mkdtemp(), "assets.txt")
        self.deleted = []
        self.deleters = {k: (lambda n, k=k: self.deleted.append((k, n))) for k in owned_cleanup.DELETE_COMMANDS}

    def test_every_recorded_kind_is_deleted_once_and_unrecorded_ones_never(self):
        for kind, ident in [("job", "11"), ("dashboard", "d1"), ("genie", "g1"), ("alert", "a1"), ("app", "inspire-c98-x"), ("job", "11")]:
            self.oc.record_asset(self.ledger, kind, ident)
        failed = self.oc.teardown(self.ledger, self.deleters, log=lambda m: None)
        self.assertEqual(sorted(self.deleted), [("alert", "a1"), ("app", "inspire-c98-x"), ("dashboard", "d1"), ("genie", "g1"), ("job", "11")])
        self.assertEqual(failed, [])

    def test_one_failing_delete_does_not_stop_the_rest_and_is_reported(self):
        self.oc.record_asset(self.ledger, "job", "1")
        self.oc.record_asset(self.ledger, "genie", "g")
        def boom(n): raise RuntimeError("denied")
        self.deleters["job"] = boom
        failed = self.oc.teardown(self.ledger, self.deleters, log=lambda m: None)
        self.assertEqual(self.deleted, [("genie", "g")])
        self.assertEqual(failed, [("job", "1")])

    def test_shared_apps_and_unknown_kinds_are_refused(self):
        self.oc.record_asset(self.ledger, "app", "inspire-live-walk-sales-2")
        open(self.ledger, "a").write("bogus:x\n")
        self.oc.teardown(self.ledger, self.deleters, log=lambda m: None)
        self.assertEqual(self.deleted, [])

    def test_guard_tears_down_in_finally_when_the_body_raises(self):
        with self.assertRaises(RuntimeError):
            with self.oc.teardown_guard(self.ledger, self.deleters, log=lambda m: None):
                self.oc.record_asset(self.ledger, "alert", "a9")
                raise RuntimeError("killed")
        self.assertEqual(self.deleted, [("alert", "a9")])

    def test_walk_job_runs_the_teardown_in_a_finally(self):
        src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "walk_job.py")).read()
        self.assertIn("owned_cleanup.teardown_guard(", src)


class WalkSafety(unittest.TestCase):
    # REQ-1534 rework: teardown never deletes the App being walked or an asset that existed before the walk; the child stops first.
    def setUp(self):
        import owned_cleanup as oc
        self.oc = oc
        self.ledger = os.path.join(tempfile.mkdtemp(), "l.txt")
        self.deleted = []
        self.deleters = {k: (lambda i, k=k: self.deleted.append((k, i))) for k in oc.DELETE_COMMANDS}

    def test_the_app_being_walked_is_never_deleted_even_when_recorded(self):
        self.oc.record_asset(self.ledger, "app", "inspire-c98-walked")
        self.oc.record_asset(self.ledger, "app", "inspire-c98-built")
        self.oc.teardown(self.ledger, self.deleters, log=lambda m: None, walked_app="inspire-c98-walked")
        self.assertEqual(self.deleted, [("app", "inspire-c98-built")])

    def test_walked_app_name_comes_from_the_url_host(self):
        self.assertEqual(self.oc.walked_app_name("https://inspire-c98-walked-1234567890123.4.azure.databricksapps.com/"), "inspire-c98-walked")
        self.assertEqual(self.oc.walked_app_name(""), "")

    def test_an_asset_that_existed_before_the_walk_is_never_deleted(self):
        self.oc.record_asset(self.ledger, "app", "inspire-c98-preexisting")
        self.oc.record_asset(self.ledger, "job", "5")
        self.oc.record_asset(self.ledger, "job", "6")
        existing = self.oc.snapshot({"app": lambda: ["inspire-c98-preexisting"], "job": lambda: ["5"]}, log=lambda m: None)
        self.oc.teardown(self.ledger, self.deleters, log=lambda m: None, existing=existing)
        self.assertEqual(self.deleted, [("job", "6")])

    def test_a_failing_snapshot_raises_so_the_caller_deletes_nothing(self):
        def boom(): raise RuntimeError("list denied")
        with self.assertRaises(RuntimeError):
            self.oc.snapshot({"job": boom}, log=lambda m: None)

    def test_the_child_is_stopped_before_the_teardown_runs(self):
        order = []
        self.oc.record_asset(self.ledger, "job", "1")
        deleters = {"job": lambda i: order.append("delete")}
        with self.oc.teardown_guard(self.ledger, deleters, log=lambda m: None, stop=lambda: order.append("stop")):
            pass
        self.assertEqual(order, ["stop", "delete"])

    def test_stop_child_kills_a_child_that_ignores_sigterm(self):
        import subprocess
        p = subprocess.Popen(["bash", "-c", "trap '' TERM; echo up; while true; do :; done"], stdout=subprocess.PIPE, text=True, start_new_session=True)
        p.stdout.readline()  # the trap is installed once it prints
        self.oc.stop_child(p, grace=1)
        self.assertIsNotNone(p.poll())
        p.stdout.close()

    def test_walk_job_wires_snapshot_walked_app_and_stop_in_the_parent(self):
        src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "walk_job.py")).read()
        for needle in ("owned_cleanup.snapshot(", "walked_app_name(app)", "stop_child(p)", "start_new_session=True"):
            self.assertIn(needle, src)
