import importlib.util
import json
import os
import sys
import tempfile
import types

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
AGENT_ROOT = os.path.dirname(HERE)
if AGENT_ROOT not in sys.path:
    sys.path.insert(0, AGENT_ROOT)
SERVER = os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

for _name in [name for name in os.environ if name.startswith(("DATABRICKS_", "ARM_", "AZURE_", "GOOGLE_CREDENTIALS"))]:
    del os.environ[_name]
ISOLATED_DATABRICKS_CONFIG = os.path.join(tempfile.mkdtemp(prefix="inspire-tests-"), "databrickscfg")
open(ISOLATED_DATABRICKS_CONFIG, "w").close()
os.environ["DATABRICKS_CONFIG_FILE"] = ISOLATED_DATABRICKS_CONFIG

import _pgimpl  # noqa: E402

if _pgimpl.needs_python_impl(os.environ):
    os.environ["PSYCOPG_IMPL"] = "python"

import _agentload  # noqa: E402
import _nbload  # noqa: E402
from _samebytes import first_difference  # noqa: E402

LONG_COMPARE = 64 * 1024


def pytest_assertrepr_compare(config, op, left, right):
    if op == "==" and type(left) is type(right) and isinstance(left, (str, bytes)) and max(len(left), len(right)) > LONG_COMPARE:
        return ["%s of %d and %d differ" % (type(left).__name__, len(left), len(right)), first_difference(left, right)]

RELEASE = os.path.join(os.path.dirname(HERE), "release")
RELEASE_TOOLS = ("rc_settings", "rc_install", "rc_release", "isolation", "infra_install")
LEAK_RULES = '''import re
LEAK = re.compile(r"leaky-word")
BENIGN = {"leaky-word.example"}
LONG = re.compile(r"(?<![0-9A-Za-z.])[1-9][0-9]{14,18}(?![0-9A-Za-z])")


def synthetic(num):
    return len(set(num)) <= 4
'''


@pytest.fixture
def release_tool(tmp_path, monkeypatch):
    (tmp_path / "leak_scan.py").write_text(LEAK_RULES, encoding="utf-8")
    settings = {
        "profile": "test-profile", "warehouse": "wh0", "catalog": "test_cat", "scratch_app": "scratch-app",
        "protected_apps": ["kept-app", "kept-app-2"], "watched_service_principals": ["sp-watched"], "workspace_folder": "rc_tests",
        "work": str(tmp_path / "work"), "leak_scan": str(tmp_path / "leak_scan.py"), "extra_leak_pattern": r"secret-host",
        "repo_dir": str(tmp_path / "repo"), "branch": "feat/test", "latest_tag": "v0.0.1", "compare_to": "v0.0.0",
        "probe": str(tmp_path / "probe.json"), "assets_cache": str(tmp_path / "cache"),
        "infra_base": str(tmp_path / "out"), "infra_envs": str(tmp_path / "envs.json"),
        "isolation": {"watched_apps": ["kept-app"], "lakebase_project": "lb-project", "lakebase_catalog": "lb_cat",
                      "catalogs": ["kept_cat"], "schemas": ["kept_cat._inspire"], "folders": ["/Shared/kept"],
                      "trees": ["/Shared/kept/assets/v0.0.1"], "acl_folders": ["/Shared/kept"], "own_paths": ["/v9.9.9"]},
    }
    path = tmp_path / "settings.json"

    def write():
        path.write_text(json.dumps(settings), encoding="utf-8")

    write()
    monkeypatch.setenv("INSPIRE_RC_SETTINGS", str(path))
    for name in ("databricks", "databricks.sdk", "databricks.sdk.config", "databricks.sdk.errors", "databricks.sdk.service",
                 "databricks.sdk.service.jobs", "databricks.sdk.service.workspace", "databricks.sdk.service.sql"):
        monkeypatch.setitem(sys.modules, name, types.ModuleType(name))
    class SdkStub:
        def __init__(self, **kwargs):
            self.kwargs = kwargs

    sys.modules["databricks.sdk"].WorkspaceClient = SdkStub
    sys.modules["databricks.sdk.config"].Config = SdkStub
    for name in ("NotFound", "PermissionDenied"):
        setattr(sys.modules["databricks.sdk.errors"], name, type(name, (Exception,), {}))
    for name in ("jobs", "workspace", "sql"):
        setattr(sys.modules["databricks.sdk.service"], name, sys.modules[f"databricks.sdk.service.{name}"])

    def load(name):
        for tool in RELEASE_TOOLS:
            sys.modules.pop(tool, None)
        write()
        spec = importlib.util.spec_from_file_location(name, os.path.join(RELEASE, f"{name}.py"))
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module

    yield types.SimpleNamespace(load=load, settings=settings, path=path, write=write, release=RELEASE, root=tmp_path)
    for tool in RELEASE_TOOLS:
        sys.modules.pop(tool, None)


REAL_SDK_MODULES = {"c35_loadtests_test", "c35_loadgw_test", "req515_no_credentials_preload_test"}  # test modules that import the real SDK, not the loader's stubs


@pytest.fixture(autouse=True)
def _restore_sdk_modules(request):
    """No test leaves a databricks.* stub (or a real-SDK import) in sys.modules for the next one."""
    with _nbload.sdk_modules_restored(real=request.module.__name__ in REAL_SDK_MODULES):
        yield


@pytest.fixture(autouse=True)
def _restore_app_shell_imports():
    path = list(sys.path)
    shells = {name: module for name, module in sys.modules.items() if name.startswith("shell_")}
    yield
    for name in [name for name in sys.modules if name.startswith("shell_") and name not in shells]:
        del sys.modules[name]
    sys.modules.update(shells)
    sys.path[:] = path


@pytest.fixture(autouse=True)
def viewer_gate_is_tested_elsewhere(request, monkeypatch):
    """SEC-02 (REQ-518): the MVP App viewer gate (Shell.viewer_gate) runs on every route and fails closed for an App with no `sources`.
    Unit tests under tests/unit probe handlers with settings and headers that name no sources or token, so the gate is off for them.
    The gate itself is tested by tests/test_sec0*.py (outside tests/unit), which build their own Shell and keep the real gate."""
    if os.sep + "unit" + os.sep in str(request.node.fspath):
        shell_core = sys.modules.get("shell_core")
        if shell_core is not None and hasattr(shell_core, "Shell"):
            monkeypatch.setattr(shell_core.Shell, "viewer_gate", lambda self, headers: None)
    yield


@pytest.fixture(scope="session")
def agent_ns():
    """The shared, read-only agent namespace. Do not rebind names in it."""
    return _agentload.load_agent_namespace()


@pytest.fixture(autouse=True)
def _restore_shared_agent_ns():
    # REQ-225: every cached shared namespace is restored, whichever fixture a test took it from (`agent_ns`, or a
    # module fixture calling load_agent_namespace()); a stub set on it never reaches the next test.
    saved = [(ns, dict(ns)) for ns in list(_agentload._NS_CACHE.values())]
    yield
    for ns, before in saved:
        for name in [name for name in ns if name not in before]:
            del ns[name]
        ns.update(before)


@pytest.fixture
def fresh_ns():
    """An unshared agent namespace for tests that mutate module globals."""
    return _agentload.fresh_agent_namespace()


class FakeServingEndpoint:
    """One row of a `serving_endpoints.list()` answer, shaped the way the SDK shapes it.

    The Databricks SDK is stubbed offline, so a real listing is unobtainable and every
    discovery test would otherwise be testing the seed pool. Injecting the inventory is what
    lets a test name an endpoint that does not exist yet.
    """

    def __init__(self, name, task="llm/v1/chat", ready=True, entity_kind="foundation",
                 payload=None):
        self.name = name
        self.task = task
        self.state = types.SimpleNamespace(ready="READY" if ready else "NOT_READY")
        entity = {}
        if entity_kind == "foundation":
            entity = {"foundation_model": {"name": name}}
        elif entity_kind == "external":
            entity = {"external_model": {"name": name}}
        elif entity_kind == "custom":
            entity = {"entity_name": name}
        self.config = types.SimpleNamespace(served_entities=[entity])
        self._payload = dict(payload or {})
        self._payload.setdefault("name", name)

    def as_dict(self):
        return dict(self._payload)


class FakeWorkspaceClient:
    """A workspace whose endpoint inventory the caller chose.

    `listing=None` reproduces a workspace that refuses the call (missing grant, API error),
    which is the only way discovery is allowed to fall through to the seed pool.
    """

    def __init__(self, listing, host="https://example.workspace.cloud.databricks.com"):
        self.config = types.SimpleNamespace(host=host)
        outer = self

        class _Endpoints:
            @staticmethod
            def list():
                if outer._listing is None:
                    raise PermissionError("PERMISSION_DENIED: serving_endpoints.list")
                return list(outer._listing)

        self._listing = listing
        self.serving_endpoints = _Endpoints()


def endpoints(*names, **kw):
    return [FakeServingEndpoint(n, **kw) for n in names]


def rebind_models(ns, listing, host="https://example.workspace.cloud.databricks.com", **kw):
    """Re-run discovery in `ns` against an injected inventory and return the bound roster."""
    ns["discover_and_bind_roles"](w=FakeWorkspaceClient(listing, host=host), force=True, **kw)
    return ns["TECHNICAL_CONTEXT"]["models"]


@pytest.fixture
def spark_session():
    pytest.importorskip("pyspark")
    from pyspark.sql import SparkSession

    spark = getattr(pytest, "ci_spark", None) or SparkSession.getActiveSession()
    if spark is None:
        pytest.skip("no Spark session: serverless_ci_runner hands the notebook session to tests that take spark_session")
    with _nbload.real_types_restored():
        yield spark
