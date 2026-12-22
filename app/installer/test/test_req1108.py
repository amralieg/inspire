"""REQ-1108: install must not fail while the App compute is still STARTING after 5 minutes.

The wait is COMPUTE_WAIT_MINUTES (30). Must-keep: compute that turns ACTIVE after ~7 minutes of STARTING is reached.
Planted: the same step with the wait set back to 5 minutes (a stub of the module constant, nothing written into src) fails with the walk506c message.
"""
import contextlib
import io
import types
import unittest

import support
from test_setup import Resp, WANTED_YAML

setup = support.load_setup()
STARTING_POLLS = 42  # 42 polls x 10 s = 7 minutes


def run_step(wait_minutes):
    asked = {"gets": 0}

    def api(method, path, body=None):
        return Resp(409, {}, "App already exists") if path == "/api/2.0/apps" else Resp(200, {})

    def api_get(path):
        if path != "/api/2.0/apps/inspire-ai":
            return {"Resources": []}
        asked["gets"] += 1
        state = "STARTING" if asked["gets"] <= STARTING_POLLS else "ACTIVE"
        return {"compute_status": {"state": state}, "description": setup.app_description("v1.4.0"),
                "user_api_scopes": list(setup.INSPIRE_APP_OWN_SCOPES)}

    saved = (setup.write_app_yaml_deploy, setup.time, setup.COMPUTE_WAIT_MINUTES)
    setup.write_app_yaml_deploy = lambda *a: WANTED_YAML
    setup.time = types.SimpleNamespace(sleep=lambda s: None)
    setup.COMPUTE_WAIT_MINUTES = wait_minutes
    ctx = {"api": api, "api_get": api_get, "SOURCE_FOLDER": "/Workspace/Shared/inspire-ai/apps/inspire-ai/b", "INSPIRE_DB": "main._inspire",
           "WAREHOUSE_ID": "wh", "NOTEBOOK_PATH": "/n", "SP_NAME": "inspire-ai-sp", "APP_NAME": "inspire-ai", "APP_FOLDER": "/Shared/inspire-ai",
           "ASSETS_PARENT": "/Workspace/Shared/inspire-ai", "CATALOG": "main", "RELEASE_VERSION": "v1.4.0"}
    out, error = io.StringIO(), None
    try:
        with contextlib.redirect_stdout(out):
            setup.step_create_app_and_find_sp(ctx)
    except RuntimeError as e:
        error = str(e)
    finally:
        setup.write_app_yaml_deploy, setup.time, setup.COMPUTE_WAIT_MINUTES = saved
    return out.getvalue(), error


class Req1108(unittest.TestCase):
    def test_compute_that_stays_starting_for_seven_minutes_is_waited_for(self):
        out, error = run_step(setup.COMPUTE_WAIT_MINUTES)
        self.assertIn("Compute: ACTIVE", out)
        self.assertFalse(error and "did not reach ACTIVE" in error, error)

    def test_planted_five_minute_wait_is_caught(self):
        out, error = run_step(5)
        self.assertNotIn("Compute: ACTIVE", out)
        self.assertIn("did not reach ACTIVE after 5 minutes (still STARTING", error or "")


if __name__ == "__main__":
    unittest.main()
