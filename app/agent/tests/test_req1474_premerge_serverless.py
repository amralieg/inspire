import os
import subprocess

APP = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SCRIPT = os.path.join(APP, "scripts", "premerge-check.sh")


def run_script(tmp_path, env_extra):
    bindir = tmp_path / "bin"
    bindir.mkdir()
    log = tmp_path / "calls.log"
    for name in ("node", "python3"):
        stub = bindir / name
        stub.write_text('#!/bin/sh\necho "%s $*" >> %s\nexit 0\n' % (name, log))
        stub.chmod(0o755)
    env = dict(os.environ, PATH=str(bindir) + os.pathsep + os.environ["PATH"], **env_extra)
    env.pop("INSPIRE_PREMERGE_SERVERLESS", None) if "INSPIRE_PREMERGE_SERVERLESS" not in env_extra else None
    done = subprocess.run(["bash", SCRIPT], env=env, capture_output=True, text=True)
    return done.returncode, log.read_text().splitlines()


def test_the_premerge_check_submits_the_serverless_gate_when_asked(tmp_path):
    rc, calls = run_script(tmp_path, {"INSPIRE_PREMERGE_SERVERLESS": "1"})
    assert rc == 0
    assert any(c.startswith("python3 scripts/serverless_ci.py gate --node-bundle --profiles my-aws,my-uae,my-gcp") for c in calls)


def test_the_premerge_check_stays_local_without_the_switch(tmp_path):
    rc, calls = run_script(tmp_path, {})
    assert rc == 0
    assert not any("serverless_ci.py" in c for c in calls)
