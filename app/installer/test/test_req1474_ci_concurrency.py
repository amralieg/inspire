"""REQ-1474: per-merge CI runs must not queue behind one another on a single concurrency group."""
import pathlib
import re

import yaml

WF = pathlib.Path(__file__).resolve().parents[3] / ".github" / "workflows"


def _group(expr, ref, sha):
    """Evaluate the small subset of GitHub expressions the group string may use."""
    def sub(m):
        e = m.group(1).strip()
        if e == "github.workflow":
            return "ci"
        if e == "github.ref":
            return ref
        if e == "github.sha":
            return sha
        if e == "github.ref_name":
            return ref.split("/", 2)[-1]
        mt = re.fullmatch(r"github\.ref == '([^']+)' && github\.sha \|\| github\.ref", e)
        if mt:
            return sha if ref == mt.group(1) else ref
        raise AssertionError("unsupported expression in concurrency group: " + e)
    return re.sub(r"\$\{\{(.*?)\}\}", sub, expr)


def _ci():
    return yaml.safe_load((WF / "ci.yml").read_text())


def test_no_self_hosted_serial_runner():
    for f in WF.glob("*.yml"):
        assert "self-hosted" not in f.read_text(), f.name


def test_two_dev_runs_use_different_groups():
    g = _ci()["concurrency"]["group"]
    assert _group(g, "refs/heads/dev", "a" * 40) != _group(g, "refs/heads/dev", "b" * 40)


def test_other_refs_group_per_ref_and_cancel_in_progress():
    c = _ci()["concurrency"]
    g = c["group"]
    assert _group(g, "refs/heads/wip/x", "a" * 40) == _group(g, "refs/heads/wip/x", "b" * 40)
    assert _group(g, "refs/heads/wip/x", "a" * 40) != _group(g, "refs/heads/wip/y", "a" * 40)
    assert "github.ref != 'refs/heads/dev'" in str(c["cancel-in-progress"])
