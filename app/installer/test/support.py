import hashlib
import importlib.util
import io
import json
import pathlib
import sys
import types
import urllib.error
import zipfile

HERE = pathlib.Path(__file__).resolve().parent
INSTALLER_DIR = HERE.parent
sys.path.insert(0, str(INSTALLER_DIR))

import release

VERSION = "v1.3.0"
RELEASE_BASE = f"https://github.com/amralieg/inspire/releases/download/{VERSION}"
FAKE_MODULE = (
    "def run(env):\n"
    "    env['displayHTML']('<p>installed</p>')\n"
    "    return {'ran': sorted(env['files']), 'source': env['source'],\n"
    "            'version': env['manifest']['version'], 'settings': env['settings']}\n"
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


NOTEBOOK_ASSET = ("notebook/app_shell.b64", b"shell" * 300)


def notebook_pins(asset=NOTEBOOK_ASSET):
    return {"app_shell": {"file": asset[0], "repo": "agent/app_shell/app_shell.b64", "sha256": sha(asset[1]), "size": len(asset[1])}}


def agent_notebook(version=VERSION, pins=None):
    pin = f"INSPIRE_NOTEBOOK_ASSETS = {json.dumps(notebook_pins() if pins is None else pins)}\n"
    cells = [{"cell_type": "markdown", "metadata": {}, "source": ["# Agent"]},
             {"cell_type": "code", "metadata": {}, "source": [f'__AGENT_VERSION__ = "{version}"\n', pin, "print(1)"],
              "outputs": [], "execution_count": None}]
    return json.dumps({"cells": cells, "metadata": {}, "nbformat": 4, "nbformat_minor": 5}).encode("utf-8")


def agent_lib(version=VERSION, pins=None):
    pin = f"INSPIRE_NOTEBOOK_ASSETS = {json.dumps(notebook_pins() if pins is None else pins)}\n"
    return f'__AGENT_VERSION__ = "{version}"\n{pin}print(1)\n'.encode("utf-8")


def agent_split(version=VERSION, pins=None, lib=None):
    """The split agent: the two thin notebooks pin the sha256 of inspire_lib.py."""
    lib = agent_lib(version, pins) if lib is None else lib
    out = {"inspire_lib.py": lib}
    for name in ("inspire_discover", "inspire_generate"):
        cells = [{"cell_type": "markdown", "metadata": {}, "source": [f"# {name}"]},
                 {"cell_type": "code", "metadata": {}, "source": [f'INSPIRE_LIB_SHA256 = "{sha(lib)}"\n', "print(1)"],
                  "outputs": [], "execution_count": None}]
        out[f"{name}.ipynb"] = json.dumps({"cells": cells, "metadata": {}, "nbformat": 4, "nbformat_minor": 5}).encode("utf-8")
    return out


def make_app_zip(path, version=VERSION, module=FAKE_MODULE, extra=None):
    files = {
        "app.yaml": b"command:\n  - \"bash\"\n",
        "backend/server.js": b"console.log('inspire')\n",
        **agent_split(version),
        "dbx_generate_demo_data.py": b"# Databricks notebook source\nprint('demo')\n",
        "installer/inspire_setup.py": module.encode("utf-8"),
    }
    files.update(extra or {})
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, data in files.items():
            archive.writestr(name, data)
    return files


def make_assets(folder, version=VERSION, files=None):
    folder = pathlib.Path(folder)
    files = dict({NOTEBOOK_ASSET[0]: NOTEBOOK_ASSET[1]}, **(files or {"fonts/inter-400.ttf": b"font" * 600,
                 "cli/databricks-cli-x86_64.zip": bytes(range(256)) * 40, "licenses/inter.txt": b"SIL Open Font License\n"}))
    entries = []
    for name, data in files.items():
        (folder / name).parent.mkdir(parents=True, exist_ok=True)
        (folder / name).write_bytes(data)
        entries.append({"kind": name.split("/")[0].rstrip("s"), "name": name, "file": name, "size": len(data), "sha256": sha(data)})
    (folder / "manifest.json").write_text(json.dumps({"format": 1, "inspire_version": version, "files": entries}), encoding="utf-8")
    return files


def build_release(tmp, name="release", version=VERSION, module=FAKE_MODULE, assets=None, extra=None, tag=None):
    tmp = pathlib.Path(tmp)
    app_zip = tmp / f"{name}-app.zip"
    make_app_zip(app_zip, version, module, extra)
    assets_dir = tmp / f"{name}-assets"
    assets_dir.mkdir()
    make_assets(assets_dir, version, assets)
    out = tmp / name
    release.build(str(app_zip), str(assets_dir), str(out), tag or version)
    return out


def v130_manifest(manifest, part_bytes=4096):
    old = json.loads(json.dumps(manifest))
    for entry in old["files"]:
        stem = entry["name"].split(".", 1)[0]
        count = max(1, -(-entry["size"] // part_bytes))
        sizes = [part_bytes] * (count - 1) + [entry["size"] - part_bytes * (count - 1)]
        entry["parts"] = [{"name": f"{stem}.part{i:02d}", "size": size, "sha256": "0" * 64} for i, size in enumerate(sizes, 1)]
    return old


class FakeWidgets:
    def __init__(self, existing=None):
        self.state = {name: dict(widget) for name, widget in (existing or {}).items()}
        self.removed_this_cell = set()
        self.calls = []

    def new_cell(self):
        self.removed_this_cell.clear()

    def _create(self, kind, name, default, choices, label):
        self.calls.append(("create", kind, name, default))
        if len(choices) >= 1024:
            raise ValueError(f"com.databricks.dbutils_v1.TooManyDefaultChoices: Too many default choices ({len(choices)}). Limit is 1024.")
        if kind in ("dropdown", "multiselect") and default not in choices:
            raise ValueError(f"DefaultValueNotInChoicesList: default {default!r} is not one of the choices of {name}")
        if name in self.removed_this_cell or name in self.state:
            return None
        self.state[name] = {"kind": kind, "value": default, "choices": list(choices), "label": label}
        return None

    def dropdown(self, name, default, choices, label=None):
        return self._create("dropdown", name, default, choices, label)

    def combobox(self, name, default, choices, label=None):
        return self._create("combobox", name, default, choices, label)

    def multiselect(self, name, default, choices, label=None):
        return self._create("multiselect", name, default, choices, label)

    def get(self, name):
        if name not in self.state:
            raise ValueError(f"InputWidgetNotDefined: {name}")
        return self.state[name]["value"]

    def remove(self, name):
        self.calls.append(("remove", name))
        if name not in self.state:
            raise ValueError(f"InputWidgetNotDefined: {name}")
        del self.state[name]
        self.removed_this_cell.add(name)

    def pick(self, name, value):
        if self.state[name]["kind"] == "dropdown" and value not in self.state[name]["choices"]:
            raise ValueError(f"{value!r} is not a choice of the dropdown {name}")
        if self.state[name]["kind"] == "multiselect":
            picked = [v for v in value.split(",") if v]
            unknown = [v for v in picked if v not in self.state[name]["choices"]]
            if unknown:
                raise ValueError(f"{unknown!r} is not a choice of the multiselect {name}")
        self.state[name]["value"] = value


def load_starter(stage):
    stage = pathlib.Path(stage)
    stage.mkdir(parents=True, exist_ok=True)
    stamped = stage / "inspire_installer_stamped.py"
    stamped.write_text(release.stamp(release.STARTER, VERSION), encoding="utf-8")
    ns = release.load_starter(stamped)
    ns["STAGE"] = str(stage)
    shown = []
    ns["displayHTML"] = shown.append
    ns["shown"] = shown
    return ns


def requests_stub():
    """The stand-in for `requests` when it is not installed: the real exception tree (requests.exceptions, HTTPError(msg, response=...)),
    models.Response and the verbs, so a path that raises or catches ConnectTimeout, ReadTimeout or ConnectionError behaves as it does
    against the real library (C78-DEV-RED-REDACT, C78-SETUP-STUB-CONNECTTIMEOUT)."""
    requests = types.ModuleType("requests")
    # mirrors the parts of requests the tests build: HTTPError(msg, response=...) and models.Response (C78-DEV-RED-REDACT)
    class Response:
        def __init__(self):
            self.status_code, self.url, self.headers, self._content = None, "", {}, b""

        def json(self):
            return json.loads(self._content)

    class RequestException(OSError):
        def __init__(self, *args, response=None, **kwargs):
            super().__init__(*args)
            self.response = response

    class HTTPError(RequestException):
        pass

    class ConnectionError(RequestException):
        pass

    class Timeout(RequestException):
        pass

    class ConnectTimeout(ConnectionError, Timeout):
        pass

    class ReadTimeout(Timeout):
        pass

    def _no_network(*args, **kwargs):
        raise ConnectionError("requests is not installed: the test stub has no network")

    requests.exceptions = types.SimpleNamespace(RequestException=RequestException, HTTPError=HTTPError, ConnectionError=ConnectionError,
                                                Timeout=Timeout, ConnectTimeout=ConnectTimeout, ReadTimeout=ReadTimeout)
    requests.get = requests.post = requests.put = requests.patch = requests.delete = _no_network
    requests.models = types.SimpleNamespace(Response=Response)
    requests.utils = types.SimpleNamespace(quote=lambda s: s)
    return requests


def load_setup():
    try:
        import databricks.sdk
        import databricks.sdk.service.sql
    except ImportError:
        databricks = types.ModuleType("databricks")
        sdk = types.ModuleType("databricks.sdk")
        service = types.ModuleType("databricks.sdk.service")
        sql = types.ModuleType("databricks.sdk.service.sql")
        sdk.WorkspaceClient = object
        sql.StatementState = types.SimpleNamespace(SUCCEEDED="SUCCEEDED", FAILED="FAILED", PENDING="PENDING", RUNNING="RUNNING")
        sys.modules.update({"databricks": databricks, "databricks.sdk": sdk, "databricks.sdk.service": service,
                            "databricks.sdk.service.sql": sql})
    try:
        import requests
    except ImportError:
        requests = requests_stub()
        sys.modules["requests"] = requests
    spec = importlib.util.spec_from_file_location("inspire_setup_under_test", INSTALLER_DIR / "inspire_setup.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class FakeResponse(io.BytesIO):
    def __init__(self, data, url):
        super().__init__(data)
        self.url = url

    def geturl(self):
        return self.url


class FakeGitHub:
    def __init__(self, base, folder=None, files=None, fail=None):
        self.base = base.rstrip("/")
        self.files = dict(files or {})
        if folder:
            self.files.update({path.name: path.read_bytes() for path in pathlib.Path(folder).iterdir()})
        self.fail = fail
        self.requested = []

    def __call__(self, url, repo, timeout):
        self.requested.append(url.rsplit("/", 1)[-1])
        if self.fail:
            raise self.fail
        name = url[len(self.base) + 1:] if url.startswith(self.base + "/") else None
        if name not in self.files:
            raise urllib.error.HTTPError(url, 404, "Not Found", {}, None)
        return FakeResponse(self.files[name], url)


def grants_stub():
    """A `w.grants` fake whose get_effective says the principal holds ALL_PRIVILEGES, so the installer's grant read-back finds nothing missing."""
    held = types.SimpleNamespace(privileges=[types.SimpleNamespace(privilege="ALL_PRIVILEGES")])
    return types.SimpleNamespace(get_effective=lambda securable_type, full_name, principal=None: types.SimpleNamespace(privilege_assignments=[held]),
                                 do=lambda method, path, query=None, **kw: {"privilege_assignments": [{"principal": (query or {}).get("principal"), "privileges": [{"privilege": "ALL_PRIVILEGES"}]}]})  # use as both grants and api_client
