import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import walk_teardown as wt


class Workspace:
    def __init__(self, events):
        self.events, self.apps = events, [{"name": "keep-me"}]

    def __call__(self, method, path, body=None):
        if method == "DELETE":
            self.events.append(("delete", path))
            return {}
        return {"apps": self.apps} if path.startswith("/api/2.0/apps") else {}


class ReadBeforeDelete(unittest.TestCase):
    def run_walk(self, walk):
        events = []
        api = Workspace(events)

        def body():
            api.apps = api.apps + [{"name": "inspire-walk-w620d"}]
            return walk()

        def read(result):
            events.append(("read", result))

        try:
            wt.run_with_teardown(body, api, ["w620d"], kinds=("app",), log=lambda m: None, read=read)
        except RuntimeError:
            pass
        return events

    def test_rows_are_read_before_the_walk_app_is_deleted(self):
        rows = (["R01 PASS\n", "R02 PASS\n", "R03 FAIL\n", "R04 PASS\n"], 0)
        events = self.run_walk(lambda: rows)
        self.assertEqual(events, [("read", rows), ("delete", "/api/2.0/apps/inspire-walk-w620d")])

    def test_a_walk_that_raises_is_still_read_first_then_cleaned(self):
        def boom():
            raise RuntimeError("walk threw")
        events = self.run_walk(boom)
        self.assertEqual(events, [("read", None), ("delete", "/api/2.0/apps/inspire-walk-w620d")])


if __name__ == "__main__":
    unittest.main()
