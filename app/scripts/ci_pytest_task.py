# Serverless task body: run the pytest files given as args from a workspace folder (REQ-1081). Usage: ci_pytest_task.py ROOT file...
import os, subprocess, sys
root, files = sys.argv[1], sys.argv[2:]
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "pytest"], check=True)
rc = (subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", "--rootdir", root, *files], cwd=root, env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}).returncode)
if rc:  # serverless wraps the script in IPython: a bare sys.exit(0) raises SystemExit and fails the run
    sys.exit(rc)
