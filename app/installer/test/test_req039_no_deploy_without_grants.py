import contextlib
import io
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import support

setup = support.load_setup()


def _ctx(sp, warehouse):
    calls = []

    def api(method, path, body=None):
        calls.append((method, path))
        return types.SimpleNamespace(status_code=200, text="{}", json=lambda: {})

    return {"NEW_SP_APP_ID": sp, "WAREHOUSE_ID": warehouse, "api": api, "w": object(), "CATALOG": "main", "SCHEMA": "_inspire"}, calls


class NoDeployWithoutReadGrants(unittest.TestCase):
    def _run(self, sp, warehouse):
        ctx, _ = _ctx(sp, warehouse)
        with contextlib.redirect_stdout(io.StringIO()):
            with self.assertRaises(RuntimeError) as err:
                setup.step_grant_permissions(ctx)
        return str(err.exception)

    def test_missing_service_principal_stops_before_the_deploy(self):
        said = self._run(None, "wh")
        self.assertIn("service principal was not found", said)
        self.assertIn("stopped before it deploys", said)

    def test_missing_warehouse_stops_before_the_deploy(self):
        said = self._run("SP", "")
        self.assertIn("no SQL warehouse", said)
        self.assertIn("stopped before it deploys", said)


if __name__ == "__main__":
    unittest.main()
