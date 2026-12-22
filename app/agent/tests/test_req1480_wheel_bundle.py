import importlib.util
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


def _args(*extra):
    return ci.parse_args(["--profile", "p", "--sha", SHA, "--suite", "py", "--shard", "1/4", "--repo", "."] + list(extra))


def _submit(*extra):
    api, seen = Api(), []
    ci.submit(_args(*extra), api, archiver=lambda r, s, d: open(d, "wb").close(), lister=lambda r, s: ["app/agent/tests/test_a.py"], wheeler=lambda d: seen.append(d))
    return api, seen


def test_wheel_bundle_ships_wheels_and_leaves_the_environment_without_dependencies():
    api, seen = _submit("--wheel-bundle")
    assert len(seen) == 1
    assert any(u.endswith("/" + runner.WHEEL_BUNDLE) for u in api.uploads)
    assert api.posts[0]["environments"][0]["spec"]["dependencies"] == []


def test_without_the_flag_the_dependencies_still_come_from_the_repository():
    api, seen = _submit()
    assert seen == []
    assert api.posts[0]["environments"][0]["spec"]["dependencies"] == list(runner.PIP_DEPS)


def test_runner_installs_from_the_shipped_wheels_with_no_index(tmp_path):
    snap = tmp_path / "snap" / "repo.tgz"
    snap.parent.mkdir()
    snap.write_bytes(b"")
    with tarfile.open(snap.parent / runner.WHEEL_BUNDLE, "w:gz") as tf:
        tf.add(__file__, arcname="x.whl")
    calls = []
    runner.install_deps(str(snap), str(tmp_path), str(tmp_path), runner=lambda cmd, cwd, env=None: calls.append(cmd) or (0, ""))
    assert "--no-index" in calls[0] and (tmp_path / "wheels" / "x.whl").exists()


def test_runner_without_a_bundle_installs_from_the_repository(tmp_path):
    calls = []
    runner.install_deps(str(tmp_path / "repo.tgz"), str(tmp_path), str(tmp_path), runner=lambda cmd, cwd, env=None: calls.append(cmd) or (0, ""))
    assert "--no-index" not in calls[0]
