"""REQ-1052 (C75-PY7-ENV): the unreadable-assets-folder load test passes whether or not the default assets folder exists on the machine.

Fail-before: with the folder present, nothing raised (DID NOT RAISE). The test now makes every open under /Workspace refuse, so this file
re-runs it with the folder reported as present and requires the same asset error, never a NameError.
"""
import os

import test_c66_agent_nameerr as base


def test_asset_error_not_nameerror_even_when_the_assets_folder_exists(monkeypatch):
    real_exists, real_isdir = os.path.exists, os.path.isdir
    monkeypatch.setattr(os.path, "exists", lambda p: True if str(p).startswith("/Workspace/") else real_exists(p))
    monkeypatch.setattr(os.path, "isdir", lambda p: True if str(p).startswith("/Workspace/") else real_isdir(p))
    base.test_load_with_unreadable_assets_folder_raises_the_asset_error_not_a_nameerror(monkeypatch)
