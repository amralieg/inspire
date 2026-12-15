# Databricks serverless entry point for one CI task. Args: PARTS_DIR OUT TESTFILE...
import os, subprocess, sys, time
here = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else "."
parts, out, tests = sys.argv[1], sys.argv[2], sys.argv[3:]
t0 = time.time()
p = subprocess.Popen(["bash", os.path.join(parts, "ci_task.sh"), parts, out, *tests], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
lines = list(p.stdout); rc = p.wait()
os.makedirs(out, exist_ok=True)
open(os.path.join(out, "ci.log"), "w").write("".join(lines))
print("".join(lines[-250:]))
print(f"ci rc={rc} in {time.time() - t0:.0f} s; results in {out}")
if rc != 0: raise SystemExit(f"ci red rc={rc}")
