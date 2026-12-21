import datetime, json, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
import scratch_sweep

NOW = datetime.datetime(2026, 12, 21, 12, 0, tzinfo=datetime.timezone.utc)


def ago(hours):
    return (NOW - datetime.timedelta(hours=hours)).isoformat()


APPS = [{"name": n, "update_time": ago(h)} for n, h in [
    ("inspire-uc-old", 30), ("inspire-uc-old-2", 30), ("inspire-uc-old-v2", 50),   # stale scratch and numbered copies
    ("inspire-ai", 90), ("inspire-ai-demo", 90), ("rc2g-a", 90), ("upg-b", 90), ("showcase-x", 90), ("semunity-y", 90),  # release, demo
    ("inspire-uc-fresh", 1),            # updated in the last 3 h
    ("inspire-uc-busy", 40),            # holds a running job
    ("other-team-app", 90)]]


class Sweep(unittest.TestCase):
    def run_sweep(self, apply):
        calls = []

        def api(method, path, body=None):
            calls.append((method, path))
            if path == "/api/2.0/apps":
                return {"apps": APPS}
            if path.startswith("/api/2.1/jobs/runs/list"):
                return {"runs": [{"run_name": "build inspire-uc-busy"}]}
            return {}
        out = []
        scratch_sweep.main(["--profile", "p"] + (["--apply"] if apply else []), api=api, now=NOW, log=out.append)
        return calls, "\n".join(out)

    # REQ-1560: with --apply only stale scratch names are deleted; release, demo, fresh and in-use Apps are kept.
    def test_apply_deletes_only_stale_scratch_apps(self):
        calls, _ = self.run_sweep(True)
        self.assertEqual(sorted(p for m, p in calls if m == "DELETE"),
                         ["/api/2.0/apps/inspire-uc-old", "/api/2.0/apps/inspire-uc-old-2", "/api/2.0/apps/inspire-uc-old-v2"])

    def test_without_apply_it_only_lists(self):
        calls, text = self.run_sweep(False)
        self.assertFalse([c for c in calls if c[0] == "DELETE"])
        self.assertIn("would delete inspire-uc-old-2", text)
        self.assertIn("inspire-uc-busy: named by a running job", text)

    # REQ-1560 (fails on f82f6fd24c): the PROTECTED pattern was anchored without the inspire- prefix, so the sweep listed these release and demo Apps for deletion.
    def test_real_release_demo_and_shared_app_names_are_kept(self):
        kept = ["inspire-rc2g-aws", "inspire-rc2g-uae", "inspire-rc2g-gcp", "inspire-rc2g-adp", "inspire-upg-aws", "inspire-upg-gcp",
                "inspire-showcase-c38-fraud", "inspire-showcase-c38-store", "inspire-c98-q670", "inspire-c98-q329"]
        apps = [{"name": n, "update_time": ago(90)} for n in kept + ["inspire-c98-x123", "inspire-c98-q6700"]]
        delete, keep = scratch_sweep.stale_scratch(apps, NOW)
        self.assertEqual(sorted(n for n, _ in keep), sorted(kept))
        self.assertEqual(sorted(n for n, _ in delete), ["inspire-c98-q6700", "inspire-c98-x123"])




class FakeApps:
    """A workspace apps client with a hard App limit: a create at the limit answers the real limit error."""
    def __init__(self, apps, limit, busy=""):
        self.apps, self.limit, self.busy, self.calls = list(apps), limit, busy, []

    def __call__(self, method, path, body=None):
        self.calls.append((method, path))
        if method == "GET" and path == "/api/2.0/apps":
            return {"apps": self.apps}
        if method == "GET" and path.startswith("/api/2.1/jobs/runs/list"):
            return {"runs": [{"run_name": self.busy}] if self.busy else []}
        if method == "DELETE":
            self.apps = [a for a in self.apps if "/api/2.0/apps/" + a["name"] != path]
            return {}
        if method == "POST" and path == "/api/2.0/apps":
            if len(self.apps) >= self.limit:
                raise RuntimeError(f"POST {path} failed: Workspace has reached the maximum limit of {self.limit} apps")
            self.apps.append({"name": body["name"], "update_time": NOW.isoformat()})
            return {"name": body["name"]}
        return {}


WALKS = [{"name": "inspire-walk-old", "update_time": ago(8)}, {"name": "inspire-walk-busy", "update_time": ago(9)},
         {"name": "inspire-walk-new", "update_time": ago(2)}, {"name": "inspire-ai", "update_time": ago(99)}]


class MakeRoom(unittest.TestCase):
    # REQ-1479 (fails on dev: no cleanup-then-create): at the limit the stale owned walk Apps go first, then the create succeeds.
    def test_at_the_limit_stale_walk_apps_are_deleted_then_the_app_is_created(self):
        api = FakeApps(WALKS, limit=4, busy="run of inspire-walk-busy")
        used = scratch_sweep.create_app_with_room({"p": api}, ["p"], "inspire-walk-x", now=NOW, log=lambda *_: None)
        self.assertEqual(used, "p")
        self.assertEqual([p for m, p in api.calls if m == "DELETE"], ["/api/2.0/apps/inspire-walk-old"])
        self.assertEqual(sorted(a["name"] for a in api.apps), ["inspire-ai", "inspire-walk-busy", "inspire-walk-new", "inspire-walk-x"])

    def test_nothing_not_owned_young_or_running_is_deleted(self):
        api = FakeApps(WALKS, limit=99, busy="run of inspire-walk-busy")
        scratch_sweep.make_room(api, now=NOW, log=lambda *_: None)
        self.assertEqual([p for m, p in api.calls if m == "DELETE"], ["/api/2.0/apps/inspire-walk-old"])

    # REQ-1479: when cleanup frees nothing (all Apps young), the next profile is used.
    def test_falls_back_to_the_next_profile_when_the_limit_stays(self):
        full = FakeApps([{"name": f"inspire-walk-{i}", "update_time": ago(1)} for i in range(3)], limit=3)
        roomy = FakeApps([], limit=3)
        used = scratch_sweep.create_app_with_room({"a": full, "b": roomy}, ["a", "b"], "inspire-walk-x", now=NOW, log=lambda *_: None)
        self.assertEqual(used, "b")
        self.assertEqual([a["name"] for a in roomy.apps], ["inspire-walk-x"])

    def test_every_profile_full_raises_the_limit_error(self):
        full = FakeApps([{"name": "inspire-walk-1", "update_time": ago(1)}], limit=1)
        with self.assertRaises(RuntimeError) as ctx:
            scratch_sweep.create_app_with_room({"a": full}, ["a"], "inspire-walk-x", now=NOW, log=lambda *_: None)
        self.assertIn("maximum limit", str(ctx.exception))

    def test_other_create_errors_are_not_swallowed(self):
        def api(method, path, body=None):
            if method == "POST":
                raise RuntimeError("POST failed: PERMISSION_DENIED")
            return {"apps": []} if method == "GET" and path == "/api/2.0/apps" else {}
        with self.assertRaises(RuntimeError):
            scratch_sweep.create_app_with_room({"a": api, "b": api}, ["a", "b"], "inspire-walk-x", now=NOW, log=lambda *_: None)


if __name__ == "__main__":
    unittest.main()
