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


class GuardedCommand(unittest.TestCase):
    def drive(self, existing, code):
        from owned_cleanup import guarded_command
        calls, apps = [], set(existing)
        class R:
            def __init__(s, c): s.returncode = c
        def call(cmd, **kw):
            calls.append(cmd)
            if cmd[-3:-1] == ["apps", "get"] or cmd[-2:-1] == ["get"]:
                return R(0 if cmd[-1] in apps else 1)
            if cmd[0] == "run":
                apps.add("new-app")
                return R(code)
            if "delete" in cmd:
                apps.discard(cmd[-1])
            return R(0)
        ledger = os.path.join(tempfile.mkdtemp(), "l.txt")
        try:
            guarded_command("new-app", ledger, None, ["run"], call, lambda *_: None)
        except RuntimeError:
            pass
        return calls, apps

    def test_failed_install_deletes_the_app_it_created(self):
        calls, apps = self.drive([], 3)
        self.assertNotIn("new-app", apps)
        self.assertTrue(any("delete" in c for c in calls))

    def test_pre_existing_app_survives_a_failed_install(self):
        calls, apps = self.drive(["new-app"], 3)
        self.assertIn("new-app", apps)
        self.assertFalse(any("delete" in c for c in calls))

    def test_successful_install_keeps_the_app(self):
        calls, apps = self.drive([], 0)
        self.assertIn("new-app", apps)
