"""Build inspire-assets.tar for any branch without public egress from this computer (C88-ASSETS-NO-PATH).

Serverless has egress to PyPI and GitHub, an Arclet or a Mac does not. `submit` uploads the branch source, starts one
serverless job that runs build_assets.py on it (the job is its own machine probe) and writes the tar to the workspace in
sha256-checked parts. `fetch` downloads the parts, joins them, and unpacks the assets folder rc_release.py takes as --assets.
Nothing is published; the installer stays pinned to its own release.

  python3 build_assets_serverless.py submit --profile <profile> [--ref HEAD]   -> prints "RUN <id> <folder>"
  python3 build_assets_serverless.py fetch  --profile <profile> --run <id> --folder <folder> --out <assets dir>
"""
import argparse
import hashlib
import io
import json
import os
import subprocess
import sys
import tarfile
import tempfile
import time

PART_BYTES = 8 << 20
SOURCE_PATHS = ("app/agent", "app/installer", "app/shared", "app/backend/lib/fxAverages.json", "app/frontend/src/lib/docgen/fonts", "inspire_installer.py", "LICENSE", ":(exclude)app/agent/tests")
NOTEBOOK = """# Databricks notebook source
import hashlib, io, json, os, platform, subprocess, sys, tarfile
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.workspace import ImportFormat

dbutils.widgets.text("folder", "")
FOLDER = dbutils.widgets.get("folder").strip()
assert FOLDER.startswith("/Users/"), FOLDER
PART = %(part)d
w = WorkspaceClient()
work = "/local_disk0/tmp/assets_build" if os.path.isdir("/local_disk0") else "/tmp/assets_build"
os.makedirs(work, exist_ok=True)
source = w.workspace.download(f"{FOLDER}/source.tar.gz").read()
with tarfile.open(fileobj=io.BytesIO(source), mode="r:gz") as tar:
    tar.extractall(f"{work}/src", filter="data")
with open(f"{work}/probe.json", "w") as handle:
    json.dump({"machine": platform.machine(), "version": sys.version}, handle)
done = subprocess.run([sys.executable, f"{work}/src/app/agent/release/build_assets.py", "--out", f"{work}/out", "--probe", f"{work}/probe.json",
                       "--cache", f"{work}/cache"], capture_output=True, text=True)
print((done.stdout + done.stderr)[-3000:])
assert done.returncode == 0, "build_assets.py failed: " + (done.stdout + done.stderr)[-1200:].replace(chr(10), " | ")
data = open(f"{work}/out/inspire-assets.tar", "rb").read()
parts = [data[i:i + PART] for i in range(0, len(data), PART)]
for index, part in enumerate(parts, 1):
    w.workspace.upload(f"{FOLDER}/assets.part{index:03d}", io.BytesIO(part), format=ImportFormat.RAW, overwrite=True)
dbutils.notebook.exit(json.dumps({"parts": len(parts), "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}))
""" % {"part": PART_BYTES}


def source_archive(ref="HEAD", repo="."):
    """The branch's own files the build reads, from git (not the working tree), as .tar.gz bytes."""
    tar = subprocess.run(["git", "-C", repo, "archive", "--format=tar", ref, "--", *SOURCE_PATHS], capture_output=True, check=True).stdout
    out = io.BytesIO()
    import gzip
    with gzip.GzipFile(fileobj=out, mode="wb", mtime=0) as handle:
        handle.write(tar)
    return out.getvalue()


def job_spec(folder, notebook_path, env_version):
    return {"run_name": "inspire assets build (serverless)", "tasks": [{
        "task_key": "build", "notebook_task": {"notebook_path": notebook_path, "base_parameters": {"folder": folder}},
        "environment_key": "inspire"}], "environments": [{"environment_key": "inspire", "spec": {"environment_version": env_version}}]}


def join_parts(parts, want):
    """Concatenate the downloaded parts; refuse anything whose count, size or sha256 is not the job's report."""
    if len(parts) != want["parts"]:
        raise SystemExit(f"the job wrote {want['parts']} parts, {len(parts)} were downloaded")
    data = b"".join(parts)
    if len(data) != want["size"] or hashlib.sha256(data).hexdigest() != want["sha256"]:
        raise SystemExit("the joined parts are not the tar the job built (size or sha256 differs); nothing is unpacked")
    return data


def unpack(data, out):
    """The assets folder: every tar member as a file, manifest.json included (what release.py build --assets reads)."""
    os.makedirs(out, exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        tar.extractall(out, filter="data")
    if not os.path.isfile(os.path.join(out, "manifest.json")):
        raise SystemExit(f"{out} has no manifest.json after unpacking the assets tar")
    return sorted(os.listdir(out))


def cli(profile, *args, stdin=None):
    done = subprocess.run(["databricks", *args, "--profile", profile], capture_output=True, input=stdin)
    if done.returncode:
        raise SystemExit(f"databricks {' '.join(args[:3])} failed: {(done.stderr or done.stdout).decode()[:600]}")
    return done.stdout


def put(profile, path, data, fmt="RAW", language=None):
    extra = ["--language", language] if language else []
    cli(profile, "workspace", "import", path, "--format", fmt, "--overwrite", *extra, "--file", "/dev/stdin", stdin=data)


def export(profile, path):
    """A workspace file's bytes; RAW export is refused for files and stdout is not byte-exact, so go through --file."""
    with tempfile.TemporaryDirectory() as tmp:
        target = os.path.join(tmp, "part")
        cli(profile, "workspace", "export", path, "--format", "AUTO", "--file", target)
        with open(target, "rb") as handle:
            return handle.read()


def submit(profile, ref, repo="."):
    sha = subprocess.run(["git", "-C", repo, "rev-parse", f"{ref}^{{commit}}"], capture_output=True, text=True, check=True).stdout.strip()
    me = json.loads(cli(profile, "current-user", "me", "-o", "json"))["userName"]
    folder = f"/Users/{me}/.inspire_assets_build/{sha[:12]}_{int(time.time())}"
    cli(profile, "workspace", "mkdirs", folder)
    put(profile, f"{folder}/source.tar.gz", source_archive(sha, repo))
    put(profile, f"{folder}/build", NOTEBOOK.encode(), "SOURCE", "PYTHON")
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import build_assets
    spec = job_spec(folder, f"{folder}/build", build_assets.notebook_pins()["GENIE_NOTEBOOK_ENV_VERSION"])
    run = json.loads(cli(profile, "jobs", "submit", "--no-wait", "--json", json.dumps(spec), "-o", "json"))
    print(f"RUN {run['run_id']} {folder} source {sha}")


def fetch(profile, run_id, folder, out):
    run = json.loads(cli(profile, "jobs", "get-run", str(run_id), "-o", "json"))
    state = run["state"].get("result_state") or run["state"].get("life_cycle_state")
    if state != "SUCCESS":
        raise SystemExit(f"run {run_id} is {state}, not SUCCESS; nothing is fetched")
    output = json.loads(cli(profile, "jobs", "get-run-output", str(run["tasks"][0]["run_id"]), "-o", "json"))
    want = json.loads(output["notebook_output"]["result"])
    parts = [export(profile, f"{folder}/assets.part{i:03d}") for i in range(1, want["parts"] + 1)]
    names = unpack(join_parts(parts, want), out)
    print(f"assets unpacked into {out}: {len(names)} entries, tar sha256 {want['sha256']}")
    cli(profile, "workspace", "delete", folder, "--recursive")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="stage", required=True)
    one = sub.add_parser("submit")
    one.add_argument("--profile", required=True)
    one.add_argument("--ref", default="HEAD")
    two = sub.add_parser("fetch")
    two.add_argument("--profile", required=True)
    two.add_argument("--run", required=True)
    two.add_argument("--folder", required=True)
    two.add_argument("--out", required=True)
    args = parser.parse_args(argv)
    if args.stage == "submit":
        submit(args.profile, args.ref)
    else:
        fetch(args.profile, args.run, args.folder, args.out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
