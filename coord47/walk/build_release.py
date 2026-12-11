# Databricks serverless entry point for the build task of install_sha.py.
# Args: SHA TAG FOLDER ASSETS_TAR SCRIPT_DIR
# Runs build_release.sh, then imports the stamped installer as the notebook FOLDER/inspire_installer.
import base64, os, re, subprocess, sys, time
sha, tag, folder, assets_tar, here = sys.argv[1:6]
t0 = time.time()
ansi = re.compile(r"\x1b\[[0-9;]*m")
p = subprocess.Popen(["bash", os.path.join(here, "build_release.sh"), sha, tag, folder, assets_tar],
                     stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
lines = []
for line in p.stdout:
    lines.append(ansi.sub("", line))
rc = p.wait()
os.makedirs(folder, exist_ok=True)
with open(os.path.join(folder, "build.log"), "w") as fh:
    fh.write("".join(lines))
print("".join(lines[-200:]))
if rc != 0:
    raise SystemExit(f"build_release.sh red rc={rc} after {time.time() - t0:.0f} s")
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.workspace import ImportFormat, Language
src = open(os.path.expanduser("~/rel/release/inspire_installer.py"), "rb").read()
WorkspaceClient().workspace.import_(folder.removeprefix("/Workspace") + "/inspire_installer", content=base64.b64encode(src).decode(),
                                    format=ImportFormat.SOURCE, language=Language.PYTHON, overwrite=True)
print(f"installer notebook imported; build took {time.time() - t0:.0f} s")
