# Databricks serverless entry point: runs ci_task.sh for one shard, tees the log to the workspace, fails the task on red.
import subprocess, sys, os, time, json, pathlib
sha, suite, shard, shards, outdir = sys.argv[1:6]
here = sys.argv[6] if len(sys.argv) > 6 else "/Workspace/Users/amr.ali@databricks.com/inspire_ci/c47/ci"
script = os.path.join(here, "ci_task.sh")
name = f"{suite}_{shard}of{shards}" if suite != "uifile" else "uifile"
out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True)
env = dict(os.environ)
env["REGEN_OUT"] = outdir
leak = os.path.join(here, "leak_scan.py")
if os.path.exists(leak): env["LEAK_SCAN"] = leak
t0 = time.time()
p = subprocess.Popen(["bash", script, sha, suite, shard, shards], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env)
import re
ansi = re.compile(r"\x1b\[[0-9;]*m")
lines = []
for line in p.stdout:
    lines.append(ansi.sub("", line))
rc = p.wait()
log = "".join(lines)
(out / f"{name}.log").write_text(log)
fails = [l.rstrip() for l in lines if l.startswith(("FAILED ", "ERROR ", "::fail", "::error")) or l.lstrip().startswith("✖ ")]
summ = {"sha": sha, "suite": suite, "shard": shard, "shards": shards, "rc": rc, "seconds": round(time.time() - t0), "fails": fails[:400]}
(out / f"{name}.json").write_text(json.dumps(summ, indent=1))
print("".join(lines[-150:]))
print(json.dumps({k: v for k, v in summ.items() if k != "fails"}), "fail lines:", len(fails))
if rc != 0:
    raise SystemExit(f"{name} red rc={rc}")
