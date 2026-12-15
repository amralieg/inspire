# Databricks notebook source
import hashlib
import json
import os
import time
import urllib.parse

import requests
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.workspace import ImportFormat

dbutils.widgets.text("tag", "")
dbutils.widgets.text("folder", "")
dbutils.widgets.text("mode", "whole")
dbutils.widgets.text("files", "manifest.json,inspire-app.zip,inspire-assets.tar")
dbutils.widgets.text("token_secret", "")  # "scope/key" of a GitHub token; needed for a draft (scratch-*) release
TAG, FOLDER, MODE, FILES, TOKEN_SECRET = (dbutils.widgets.get(k).strip() for k in ("tag", "folder", "mode", "files", "token_secret"))
FILES = [name for name in FILES.split(",") if name]
assert FILES and set(FILES) <= {"manifest.json", "inspire-app.zip", "inspire-assets.tar", "inspire_installer.py"}, FILES
assert TAG and FOLDER.startswith("/Users/") and MODE in ("whole", "ui"), (TAG, FOLDER, MODE)
REPO = "amralieg/inspire"
BASE = f"https://github.com/{REPO}/releases/download/{TAG}"
API = f"https://api.github.com/repos/{REPO}"
w = WorkspaceClient()
stage = "/local_disk0/tmp/rc_stage" if os.path.isdir("/local_disk0") else "/tmp/rc_stage"
os.makedirs(stage, exist_ok=True)


def draft_assets(tag, token, get=requests.get):
    """name -> asset API url of the draft release tagged `tag` (a draft is not public, so the token lists it)."""
    page = 1
    while True:
        reply = get(f"{API}/releases", params={"per_page": 100, "page": page},
                    headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}, timeout=120)
        assert reply.status_code == 200, (reply.status_code, reply.text[:200])
        releases = reply.json()
        for release in releases:
            if release["tag_name"] == tag:
                assert release["draft"], f"{tag} is a public release; stage it without a token"
                return {a["name"]: a["url"] for a in release["assets"]}
        if not releases:
            raise AssertionError(f"no draft release tagged {tag}")
        page += 1


def download(url, target, headers=None, get=requests.get):
    """Stream url to target + '.part'; the caller renames it after the checksum. requests drops the token on the redirect."""
    with get(url, headers=headers or {}, stream=True, timeout=600) as response:
        assert response.status_code == 200, (url, response.status_code)
        with open(target + ".part", "wb") as handle:
            for block in response.iter_content(1 << 20):
                handle.write(block)
    return target + ".part"


TOKEN = dbutils.secrets.get(*TOKEN_SECRET.split("/", 1)) if TOKEN_SECRET else ""
DRAFT = draft_assets(TAG, TOKEN) if TOKEN else {}


def fetch(name, expected=None):
    """Download name into stage; with expected=(sha256, size) it is moved into place only when it matches."""
    target = f"{stage}/{name}"
    if TOKEN:
        part = download(DRAFT[name], target, {"Authorization": f"Bearer {TOKEN}", "Accept": "application/octet-stream"})
    else:
        part = download(f"{BASE}/{name}", target)
    if expected is not None:
        got = digest(part)
        if got != expected:
            os.remove(part)
            raise AssertionError((name, got, expected))
    os.replace(part, target)
    return target


def digest(path):
    h, n = hashlib.sha256(), 0
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            h.update(block)
            n += len(block)
    return h.hexdigest(), n


manifest_path = fetch("manifest.json")
manifest = json.load(open(manifest_path))
listed = {e["name"]: e for e in [manifest.get("installer") or {}] + manifest["files"] if e.get("name")}
report = {"tag": TAG, "folder": FOLDER, "mode": MODE, "version": manifest["version"], "files": {}}
for name in [n for n in FILES if n != "manifest.json"]:
    fetch(name, (listed[name]["sha256"], listed[name]["size"]))
headers = w.config.authenticate()
for name in FILES:
    path, started = f"{stage}/{name}", time.time()
    if MODE == "whole":
        with open(path, "rb") as handle:
            w.workspace.upload(f"{FOLDER}/{name}", handle, format=ImportFormat.RAW, overwrite=True)
        how = "workspace/import format RAW (databricks workspace import --format RAW)"
    else:
        with open(path, "rb") as handle:
            reply = requests.post(f"{w.config.host}/api/2.0/workspace-files/import-file/{urllib.parse.quote(FOLDER.lstrip('/') + '/' + name)}",
                                  params={"overwrite": "true"}, data=handle, headers={**headers, "Content-Type": "application/octet-stream"},
                                  timeout=1800)
        assert reply.status_code == 200, (name, reply.status_code, reply.text[:300])
        how = "workspace-files/import-file (the workspace UI import)"
    report["files"][name] = {"how": how, "seconds": round(time.time() - started, 1), "bytes": digest(path)[1]}
report["listing"] = sorted((o.path.rsplit("/", 1)[1], str(o.object_type).split(".")[-1], o.size) for o in w.workspace.list(FOLDER))
print(json.dumps(report, indent=1))
dbutils.notebook.exit(json.dumps(report))
