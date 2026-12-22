import os
import re
import socket
import subprocess
from pathlib import Path

TIER_PATH = Path(__file__).with_name("tier_env.txt")
HOST_CANDIDATES = ("127.0.0.1",)


def with_credentials(env, host, token):
    if not host or not token:
        raise RuntimeError("job credentials missing: notebook context gave no host or token")
    return dict(env, DATABRICKS_HOST=host, DATABRICKS_TOKEN=token)


def working_node(path_env):
    for folder in (path_env or "").split(os.pathsep):
        candidate = os.path.join(folder, "node")
        if folder and os.path.isfile(candidate):
            try:
                if subprocess.run([candidate, "--version"], capture_output=True, timeout=30).returncode == 0:
                    return folder
            except OSError:
                continue
    return None


def _own_address():
    probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        probe.connect(("10.255.255.255", 1))
        return probe.getsockname()[0]
    except OSError:
        return None
    finally:
        probe.close()


def reachable_host(candidates=None):
    for host in (candidates if candidates is not None else (*HOST_CANDIDATES, _own_address())):
        if not host:
            continue
        server = socket.socket(socket.AF_INET)
        try:
            server.bind((host, 0))
            server.listen(1)
            client = socket.create_connection((host, server.getsockname()[1]), timeout=5)
            client.close()
            return host
        except OSError:
            continue
        finally:
            server.close()
    return None


def python313(env):
    configured = env.get("INSPIRE_PRE_314_PYTHON")
    if configured and os.path.exists(configured):
        return configured
    for folder in (env.get("PATH") or "").split(os.pathsep):
        candidate = os.path.join(folder, "python3.13")
        if folder and os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate
    return None


def provide(env):
    env = dict(env)
    have = {"node": False, "py313": False, "loopback": False}
    folder = working_node(env.get("PATH"))
    if folder:
        env["PATH"] = folder + os.pathsep + env["PATH"]
        have["node"] = True
    py = python313(env)
    if py:
        env["INSPIRE_PRE_314_PYTHON"] = py
        have["py313"] = True
    have["loopback"] = reachable_host(HOST_CANDIDATES) is not None
    host = reachable_host()
    if host:
        env["INSPIRE_TEST_HOST"] = host
    return env, have


def tier_ids(have, path=TIER_PATH):
    ids = []
    for line in Path(path).read_text().splitlines():
        cap, _, tid = line.partition("\t")
        if tid and not have.get(cap, False):
            ids.append(tid)
    return ids


def with_git_index(root):
    root = Path(root)
    if not (root / ".git").exists():
        try:
            for step in (["init", "-q"], ["add", "-A"]):
                subprocess.run(["git", "-C", str(root)] + step, check=True, capture_output=True)
        except (OSError, subprocess.CalledProcessError) as e:
            print("git index unavailable: %s" % e)
    return root


def capability_line(have):
    return "capabilities: " + ", ".join("%s=%s" % (k, have[k]) for k in sorted(have))


def shard_files(root, shard, shards):
    tests = Path(root) / "app/agent/tests"
    found = sorted(str(p.relative_to(root)) for p in tests.rglob("*.py") if p.name.startswith("test_") or p.name.endswith("_test.py"))
    return [f for i, f in enumerate(found) if i % shards == shard]


def stream(cmd, path, **kw):
    lines = []
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, **kw) as proc, open(path, "w") as sink:
        for line in proc.stdout:
            sink.write(line)
            sink.flush()
            lines.append(line)
    return proc.returncode, "".join(lines)


def pytest_args(deselect, files=None):
    args = ["-q", "-p", "no:cacheprovider", "--timeout=600", "-rfE", "--tb=line"]
    for tid in deselect:
        args += ["--deselect", tid]
    return args + (files or ["app/agent/tests"])


def counts(out):
    found = {"passed": 0, "failed": 0, "error": 0, "skipped": 0, "deselected": 0}
    summary = [l for l in out.splitlines() if re.search(r"\d+ (passed|failed|error|skipped|deselected)", l)]
    for n, word in re.findall(r"(\d+) (passed|failed|errors?|skipped|deselected)", summary[-1] if summary else ""):
        found["error" if word.startswith("error") else word] = int(n)
    return found


def exit_line(rc, out):
    c = counts(out)
    total = sum(c.values())
    return ("rc=%d | passed %d, failed %d, errors %d, skipped %d, NOT RUN tier_env: %d | collected %d"
            % (rc, c["passed"], c["failed"], c["error"], c["skipped"], c["deselected"], total))


def finish(rc, out):
    line = exit_line(rc, out)
    if rc != 0:
        plain = re.sub(r"\x1b\[[0-9;]*m", "", out)
        ids = [l.split(" - ")[0].strip() for l in plain.splitlines() if re.match(r"(FAILED|ERROR) \S+::", l)]
        raise RuntimeError(" | ".join([line] + ids))
    return line
