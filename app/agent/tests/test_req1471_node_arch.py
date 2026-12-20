"""REQ-1471: the serverless image is aarch64 but its /usr/local/bin/node is x86 (Exec format error): pick the node build for the host."""
import importlib.util
import os

import pytest

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")


def _load():
    spec = importlib.util.spec_from_file_location("serverless_ci", os.path.join(SCRIPTS, "serverless_ci.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


ci = _load()


@pytest.mark.parametrize("machine,package,tarball", [
    ("aarch64", "node-linux-arm64", "linux-arm64"),
    ("arm64", "node-linux-arm64", "linux-arm64"),
    ("x86_64", "node-linux-x64", "linux-x64"),
    ("AMD64", "node-linux-x64", "linux-x64"),
])
def test_node_build_matches_machine(machine, package, tarball):
    assert ci.node_build(machine) == (package, tarball)


def test_node_build_rejects_unknown_machine():
    with pytest.raises(ValueError, match="riscv64"):
        ci.node_build("riscv64")
