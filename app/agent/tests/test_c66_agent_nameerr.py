"""C66-AGENT-NAMEERR / REQ-590: a missing asset at load time is reported as an asset error, never as a NameError.

The agent source runs top to bottom. The result_history asset is read while it loads; when that read fails,
InspireAssets.gone() classifies the failure with implement_is_permission_denied, so that helper must be bound
before the first load-time asset read, not at the bottom of the file.
"""
import builtins

import pytest

import _agentload
from _agentload import REPO_ASSETS_ENV


def test_load_with_unreadable_assets_folder_raises_the_asset_error_not_a_nameerror(monkeypatch):
    monkeypatch.delenv(REPO_ASSETS_ENV, raising=False)
    monkeypatch.setenv("DATABRICKS_RUNTIME_VERSION", "16.0")
    monkeypatch.setattr(_agentload.os.environ, "setdefault", lambda *a, **k: None)
    # C75-PY7-ENV / REQ-1052: do not rely on /Workspace being absent: on a workspace with the assets installed the folder exists and
    # nothing raised. Make every read under /Workspace fail the way a refused or missing folder does, whatever the user or workspace.
    real_open = builtins.open

    def refusing_open(file, *args, **kwargs):
        if str(file).startswith("/Workspace/"):
            raise FileNotFoundError(2, "no such file or directory", str(file))
        return real_open(file, *args, **kwargs)

    monkeypatch.setattr(builtins, "open", refusing_open)
    path = _agentload.agent_notebook_path()
    with pytest.raises(Exception) as caught:
        _agentload._exec_agent(_agentload.agent_source(path), path)
    assert type(caught.value).__name__ == "InspireAssetError", repr(caught.value)[:300]
    assert "assets file" in str(caught.value)
