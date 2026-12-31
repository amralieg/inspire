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


if __name__ == "__main__":
    unittest.main()
