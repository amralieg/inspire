"""W61 (REQ-806 install): an install never leaves the App without the agent files a run starts from.

The table migrations an install triggers (N over N+1 data, a skip-version upgrade) run in the agent on its first run, so
their tests are app/agent/tests/unit/w61_install_migration_test.py.
"""
import contextlib
import io
import pathlib
import tempfile
import unittest

import support
import test_c51_agent_files as c51

setup = support.load_setup()
INSTALLED = {f"{c51.APP_FOLDER}/{n}": "previous version" for n in ("inspire_discover", "inspire_generate", "inspire_lib.py")}


def install(refuse=None, types=None):
    """Run the publish step over a workspace holding the previous version; returns (workspace, error)."""
    workspace, types = dict(INSTALLED), types or {}

    def api(method, path, body=None, **kw):
        if "/workspace/get-status" in path:
            at = path.split("path=", 1)[1]
            return c51.Resp(200 if at in workspace else 404, {"object_type": types.get(at, "FILE" if at.endswith(".py") else "NOTEBOOK")})
        if path == "/api/2.0/workspace/delete":
            types.pop(body["path"], None)
            workspace.pop(body["path"], None)
        elif path == "/api/2.0/workspace/import":
            if refuse and body["path"].endswith(refuse):
                return c51.Resp(500, {}, "busy")
            if body["path"] in types:
                return c51.Resp(400, {}, "RESOURCE_ALREADY_EXISTS: another object type")
            workspace[body["path"]] = "new version"
        return c51.Resp(200, {"object_type": "NOTEBOOK"})

    with tempfile.TemporaryDirectory() as tmp:
        for name, data in c51.agent_files().items():
            (pathlib.Path(tmp) / name).write_bytes(data)
        ctx = {"w": c51.Workspace(), "WAREHOUSE_ID": None, "CATALOG": "main", "SCHEMA": "_inspire", "SOURCE_FOLDER": tmp,
               "APP_NAME": "inspire-ai", "APP_FOLDER": c51.APP_FOLDER, "ASSETS_PARENT": "/Workspace/Shared/inspire-ai/assets",
               "SCHEMA_MODE": False, "USER_EMAIL": "someone@example.com", "api": api}
        error = None
        with contextlib.redirect_stdout(io.StringIO()):
            try:
                setup.step_schema_and_notebooks(ctx)
            except RuntimeError as exc:
                error = exc
    return workspace, error


class InstallOverARunningApp(unittest.TestCase):
    def test_a_reinstall_replaces_every_agent_file(self):
        workspace, error = install()
        self.assertIsNone(error)
        self.assertEqual(workspace, {path: "new version" for path in INSTALLED})

    def test_a_refused_upload_keeps_the_file_a_run_starts_from(self):
        workspace, error = install(refuse="inspire_lib.py")
        self.assertIsNotNone(error)
        self.assertEqual(workspace.get(f"{c51.APP_FOLDER}/inspire_lib.py"), "previous version",
                         "the previous inspire_lib.py was deleted before its replacement was uploaded")

    def test_an_object_of_the_other_type_is_replaced_after_deleting_it(self):
        workspace, error = install(types={f"{c51.APP_FOLDER}/inspire_lib.py": "NOTEBOOK"})
        self.assertIsNone(error)
        self.assertEqual(workspace, {path: "new version" for path in INSTALLED})


if __name__ == "__main__":
    unittest.main()
