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


class FakeWorkspace:
    """Mocked SDK: create_* records a resource, delete_* removes it; `left(run_id)` is what a run leaves behind."""
    def __init__(self):
        self.live = set()

    def create(self, kind, name):
        self.live.add((kind, name))
        return name

    def deleter(self, kind):
        return lambda ident: self.live.discard((kind, ident))

    def left(self, run_id):
        return sorted(r for r in self.live if run_id in r[1])


from owned_cleanup import RunScope, sweep_ledger  # noqa: E402

KINDS = ("app", "job", "genie", "dashboard", "alert", "run")


class RunScopeCleanup(unittest.TestCase):
    # REQ-1534 (Amr): CI runs, walks and benchmarks left Apps, dashboards, Genie spaces, alerts and jobs behind.
    def setUp(self):
        self.ws, self.log = FakeWorkspace(), []
        self.scope = RunScope({k: self.ws.deleter(k) for k in KINDS}, run_id="r1", log=self.log.append)

    def make_all(self):
        for kind in KINDS:
            self.scope.track(kind, self.ws.create(kind, self.scope.stamp(f"x-{kind}")))

    def test_a_run_that_raises_midway_leaves_zero_resources_stamped_with_its_id(self):
        with self.assertRaises(RuntimeError):
            with self.scope:
                self.make_all()
                self.assertEqual(len(self.ws.left("r1")), len(KINDS))
                raise RuntimeError("walk died")
        self.assertEqual(self.ws.left("r1"), [])

    def test_a_kill_signal_runs_the_cleanup(self):
        import signal
        with self.assertRaises(SystemExit) as caught:
            with self.scope:
                self.make_all()
                os.kill(os.getpid(), signal.SIGTERM)
        self.assertEqual(caught.exception.code, 128 + signal.SIGTERM)
        self.assertEqual(self.ws.left("r1"), [])

    def test_one_failing_delete_does_not_stop_the_others_and_is_reported(self):
        def boom(_):
            raise RuntimeError("403")
        self.scope.deleters["job"] = boom
        with self.scope:
            self.make_all()
        self.assertEqual([k for k, _ in self.ws.left("r1")], ["job"])
        self.assertEqual([k for k, _ in self.scope.failed], ["job"])

    def test_a_released_resource_outlives_the_run_and_other_runs_are_untouched(self):
        other = self.ws.create("app", "x-app-r2")
        with self.scope:
            self.make_all()
            self.scope.release("run", self.scope.stamp("x-run"))
        self.assertEqual(self.ws.left("r1"), [("run", "x-run-r1")])
        self.assertIn(("app", other), self.ws.live)

    def test_a_shared_walk_app_is_never_deleted(self):
        with self.scope:
            self.scope.track("app", self.ws.create("app", "inspire-live-walk-sales-2"))
        self.assertIn(("app", "inspire-live-walk-sales-2"), self.ws.live)

    def test_a_sigkilled_run_is_finished_from_its_ledger(self):
        ledger = os.path.join(tempfile.mkdtemp(), "run.jsonl")
        scope = RunScope({k: self.ws.deleter(k) for k in KINDS}, run_id="r9", ledger=ledger, log=self.log.append)
        scope.track("dashboard", self.ws.create("dashboard", "d-r9"))
        RunScope({k: self.ws.deleter(k) for k in KINDS}, run_id="r8", ledger=ledger).track("alert", self.ws.create("alert", "a-r8"))
        sweep_ledger(ledger, "r9", {k: self.ws.deleter(k) for k in KINDS}, self.log.append)
        self.assertEqual(self.ws.left("r9"), [])
        self.assertEqual(self.ws.left("r8"), [("alert", "a-r8")])
