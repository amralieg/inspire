"""REQ-1447: whoever works leaves no App, job, Genie space, dashboard or alert behind, and never deletes what it does not own."""
import importlib.util, os, sys, tempfile, unittest

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REAL = os.path.join(HERE, "walk_teardown.py")
MARK = "walk-r1447x"

ITEMS = {  # kind -> (list path, key, id field, the asset this walk created, one it did not, a pre-existing one)
    "app": ("/api/2.0/apps", "apps", "name"),
    "job": ("/api/2.1/jobs/list?expand_tasks=true", "jobs", "job_id"),
    "genie": ("/api/2.0/genie/spaces", "spaces", "space_id"),
    "dashboard": ("/api/2.0/lakeview/dashboards", "dashboards", "dashboard_id"),
    "alert": ("/api/2.0/alerts", "results", "id"),
}


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def fake_api(created):
    """Workspace before: one old asset per kind. After the walk: plus an owned one (carries the marker) and a foreign one."""
    state = {k: [{ITEMS[k][2]: "old1", "description": MARK} ] for k in ITEMS}  # old asset even names the marker: kept because it pre-existed
    deleted = []

    def api(method, path, body=None):
        for kind, (lp, key, idf) in ITEMS.items():
            if method == "GET" and path.split("?")[0] == lp.split("?")[0]:
                return {key: list(state[kind])}
        deleted.append((method, path, body))
        return {}
    return api, state, deleted


def run_walk(mod):
    api, state, deleted = fake_api(None)
    before = mod.snapshot(api)
    for kind, (_, _, idf) in ITEMS.items():
        nid = "7" if kind == "job" else "new1"
        state[kind] += [{idf: nid, "description": f"made by {MARK}"}, {idf: "9" if kind == "job" else "other1", "description": "someone else"}]
    mod.teardown(api, before, [MARK], log=lambda *_: None)
    return deleted


class Req1447(unittest.TestCase):
    def test_real_teardown_deletes_only_owned_new_assets_of_every_kind(self):
        deleted = run_walk(load(REAL, "real_wt"))
        self.assertEqual(len(deleted), 5)  # one per kind
        paths = " ".join(p + str(b) for _, p, b in deleted)
        for gone in ("new1", "'job_id': 7"):
            self.assertIn(gone, paths)
        for kept in ("old1", "other1", "'job_id': 9"):
            self.assertNotIn(kept, paths)

    def test_planted_teardown_that_ignores_the_marker_is_caught(self):
        src = open(REAL).read()
        broken = src.replace("or not pattern.search(json.dumps(item, default=str))", "")
        self.assertNotEqual(src, broken)
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "walk_teardown_broken.py")
            open(p, "w").write(broken)
            deleted = run_walk(load(p, "broken_wt"))
        paths = " ".join(p + str(b) for _, p, b in deleted)
        self.assertIn("other1", paths)  # the planted copy deletes a foreign asset; the real code (test above) does not

    def test_planted_teardown_that_skips_a_kind_leaves_assets_behind(self):
        src = open(REAL).read()
        # drop the alert kind entirely
        broken = src.replace('    "alert": ("/api/2.0/alerts", "results", "id", ("DELETE", "/api/2.0/alerts/{id}")),\n', "")
        self.assertNotEqual(src, broken)
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "wt_nokind.py")
            open(p, "w").write(broken)
            deleted = run_walk(load(p, "nokind_wt"))
        self.assertEqual(len(deleted), 4)  # an alert would survive: the real module deletes 5


if __name__ == "__main__":
    unittest.main()
