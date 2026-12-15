"""C88-ASSETS-NO-PATH: a fix branch gets a DRAFT release from the same build, and rc_stage_remote stages a draft."""
import ast
import hashlib
import pathlib
import re

import requests

ROOT = pathlib.Path(__file__).resolve().parents[3]
WORKFLOW = (ROOT / ".github/workflows/release-build.yml").read_text()
NOTEBOOK = ROOT / "app/agent/release/rc_stage_remote.py"


def functions():
    """The notebook's top-level defs, without its dbutils and workspace top-level code."""
    tree = ast.parse(NOTEBOOK.read_text())
    body = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in ("draft_assets", "download", "digest")]
    namespace = {"requests": requests, "hashlib": hashlib, "API": "https://api.example.test/repos/o/r"}
    exec(compile(ast.Module(body=body, type_ignores=[]), str(NOTEBOOK), "exec"), namespace)
    return namespace


class Reply:
    def __init__(self, status, payload=None, chunks=()):
        self.status_code, self.payload, self.chunks, self.text = status, payload, chunks, ""

    def json(self):
        return self.payload

    def iter_content(self, size):
        return iter(self.chunks)

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def test_workflow_builds_scratch_branches_into_a_draft_only():
    assert re.search(r"-\s*'scratch-build/\*\*'", WORKFLOW)
    assert "gh release create \"$TAG\" --draft" in WORKFLOW
    assert WORKFLOW.count("gh release create") == 2
    real = WORKFLOW[WORKFLOW.index("name: Publish the pre-release"):WORKFLOW.index("name: Publish the scratch draft")]
    assert "--draft" not in real
    assert "scratch-${name}-${SHA:0:9}" in WORKFLOW
    assert WORKFLOW.count('--out "$RUNNER_TEMP/release" --tag "$TAG"') == 1  # release.py build requires --tag
    assert WORKFLOW.count("build_assets.py") == 1  # one build, no second copy


def test_stage_resolves_a_draft_release_assets_with_the_token():
    seen = []

    def get(url, params=None, headers=None, **kw):
        seen.append((url, params["page"], headers["Authorization"]))
        pages = {1: [{"tag_name": "v1", "draft": False, "assets": []}],
                 2: [{"tag_name": "scratch-x-abc", "draft": True, "assets": [{"name": "manifest.json", "url": "https://api/assets/7"}]}]}
        return Reply(200, pages.get(params["page"], []))

    assert functions()["draft_assets"]("scratch-x-abc", "tok", get=get) == {"manifest.json": "https://api/assets/7"}
    assert [s[1] for s in seen] == [1, 2] and seen[0][2] == "Bearer tok"


def test_stage_download_writes_a_part_file_only(tmp_path):
    target = str(tmp_path / "f")
    got = functions()["download"]("u", target, get=lambda url, **kw: Reply(200, chunks=[b"ab", b"c"]))
    assert got == target + ".part" and pathlib.Path(got).read_bytes() == b"abc" and not pathlib.Path(target).exists()
