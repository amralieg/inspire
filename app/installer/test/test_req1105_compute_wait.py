"""REQ-1105 (walk506b install FAILED: "App compute did not reach ACTIVE after 5 minutes (still STARTING)", ledger REQ-1108).
Real path: step_create_app_and_find_sp + step_deploy_source. A compute that stays STARTING for 10 minutes and then turns ACTIVE must
not stop the install (the 5-minute wait did); one that never turns ACTIVE still fails, naming the wait and the state."""
import contextlib
import io
import types
import unittest

import support
from test_setup import Resp, WANTED_YAML

setup = support.load_setup()
APP = "inspire-ai"


def run_install(starting_polls):
    polls = {"n": 0}

    def api(method, path, body=None):
        return Resp(409, {}, "App already exists") if path == "/api/2.0/apps" else Resp(200, {})

    def api_get(path):
        if path == f"/api/2.0/apps/{APP}":
            polls["n"] += 1
            state = "STARTING" if polls["n"] <= starting_polls else "ACTIVE"
            return {"compute_status": {"state": state}, "description": setup.app_description("v1.4.0"),
                    "user_api_scopes": list(setup.INSPIRE_APP_OWN_SCOPES)}
        return {"Resources": []}

    saved, clock = setup.write_app_yaml_deploy, setup.time
    setup.write_app_yaml_deploy = lambda *a: WANTED_YAML
    setup.time = types.SimpleNamespace(sleep=lambda s: None)
    ctx = {"api": api, "api_get": api_get, "SOURCE_FOLDER": "/Workspace/Shared/inspire-ai/apps/inspire-ai/b", "INSPIRE_DB": "main._inspire",
           "WAREHOUSE_ID": "wh", "NOTEBOOK_PATH": "/n", "SP_NAME": "inspire-ai-sp", "APP_NAME": APP, "APP_FOLDER": "/Shared/inspire-ai",
           "ASSETS_PARENT": "/Workspace/Shared/inspire-ai/assets", "SCHEMA_MODE": False, "CATALOG": "main", "RELEASE_VERSION": "v1.4.0"}
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            setup.step_create_app_and_find_sp(ctx)
            setup.step_deploy_source(ctx)
        return None
    except RuntimeError as err:
        return str(err)
    finally:
        setup.write_app_yaml_deploy, setup.time = saved, clock


class Req1105ComputeWait(unittest.TestCase):
    def test_compute_starting_for_ten_minutes_then_active_is_not_a_compute_timeout(self):
        ten_minutes = setup._wait_polls(10)
        self.assertGreater(ten_minutes, setup._wait_polls(5))
        message = run_install(ten_minutes)
        self.assertNotIn("did not reach ACTIVE", message or "")

    def test_compute_that_never_gets_active_still_fails_and_names_the_wait(self):
        message = run_install(10 ** 6)
        self.assertIn(f"did not reach ACTIVE after {setup.COMPUTE_WAIT_MINUTES} minutes (still STARTING", message or "")
        self.assertGreaterEqual(setup.COMPUTE_WAIT_MINUTES, 10)


if __name__ == "__main__":
    unittest.main()
