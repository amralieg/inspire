import importlib.util
import json
import os
import tarfile

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
SHA = "b" * 40


def _load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(SCRIPTS, name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


ci = _load("serverless_ci")
runner = _load("serverless_ci_runner")


class Api:
    def __init__(self):
        self.uploads, self.posts = [], []

    def me(self):
        return "someone@example.com"

    def exists(self, path):
        return False

    def mkdirs(self, path):
        pass

    def upload(self, path, local):
        self.uploads.append(path)

    def import_notebook(self, path, local):
        pass

    def post(self, path, body):
        self.posts.append(body)
        return {"run_id": 7}


def _fake_deps(repo, sha, suite, dest, machine):
    open(dest, "wb").close()


def _args(*extra):
    return ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "py", "--shard", "1/4", "--repo", "."] + list(extra))


def _submit(*extra):
    api, seen = Api(), []
    ci.submit(_args(*extra), api, archiver=lambda r, s, d: open(d, "wb").close(), lister=lambda r, s: ["app/agent/tests/test_a.py"], wheeler=lambda d: seen.append(d) or open(d, "wb").close(), deps_builder=_fake_deps)
    return api, seen


def test_wheel_bundle_ships_wheels_and_leaves_the_environment_without_dependencies():
    api, seen = _submit("--wheel-bundle")
    assert len(seen) == 1
    assert any(u.endswith("/%s/manifest.json" % runner.WHEEL_BUNDLE) for u in api.uploads)
    assert api.posts[0]["environments"][0]["spec"]["dependencies"] == []


def test_a_wheel_bundle_over_the_import_cap_ships_in_parts_under_the_cap():
    class Sized(Api):
        def upload(self, path, local):
            self.uploads.append((path, os.path.getsize(local)))
    api = Sized()
    big = lambda d: open(d, "wb").write(b"w" * (runner.IMPORT_CAP + 1))
    ci.submit(_args("--wheel-bundle"), api, archiver=lambda r, s, d: open(d, "wb").close(), lister=lambda r, s: ["app/agent/tests/test_a.py"], wheeler=big, deps_builder=_fake_deps)
    wheel = [(p, n) for p, n in api.uploads if "/%s/" % runner.WHEEL_BUNDLE in p]
    assert len(wheel) >= 3 and all(n <= runner.IMPORT_CAP for _, n in wheel)


def test_the_wheel_bundle_holds_pytest_timeout_for_every_serverless_machine():
    calls = []
    ci.build_wheel_bundle("/dev/null", run=lambda cmd, check: calls.append(cmd))
    downloads = [c for c in calls if "download" in c]
    for machine in ("x86_64", "aarch64"):
        assert any("manylinux2014_" + machine in c and "pytest-timeout" in c for c in downloads), machine

def test_without_the_flag_the_dependencies_still_come_from_the_repository():
    api, seen = _submit()
    assert seen == []
    assert api.posts[0]["environments"][0]["spec"]["dependencies"] == list(runner.PIP_DEPS)


def test_runner_installs_from_the_shipped_wheels_with_no_index(tmp_path):
    snap = tmp_path / "snap" / "repo.tgz"
    snap.parent.mkdir()
    snap.write_bytes(b"")
    with tarfile.open(tmp_path / "w.tgz", "w:gz") as tf:
        tf.add(__file__, arcname="x.whl")
    parts = snap.parent / runner.WHEEL_BUNDLE
    parts.mkdir()
    (parts / "manifest.json").write_text(json.dumps(runner.split_parts(str(tmp_path / "w.tgz"), str(parts))))
    calls = []
    runner.install_deps(str(snap), str(tmp_path), str(tmp_path), runner=lambda cmd, cwd, env=None: calls.append(cmd) or (0, ""))
    assert "--no-index" in calls[0] and (tmp_path / "wheels" / "x.whl").exists()


def test_runner_without_a_bundle_installs_from_the_repository(tmp_path):
    calls = []
    runner.install_deps(str(tmp_path / "repo.tgz"), str(tmp_path), str(tmp_path), runner=lambda cmd, cwd, env=None: calls.append(cmd) or (0, ""))
    assert "--no-index" not in calls[0]
