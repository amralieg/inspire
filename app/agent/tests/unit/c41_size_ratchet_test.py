"""c41 size ratchet (~/CLAUDE.md §2 "Code size", 29 Nov 2026): CI fails when total src lines, or any file over 2,000
lines, grows past the committed baseline; net-negative changes always pass. The baseline only goes down, or up with an
approval note recorded next to it."""
import importlib.util
import json
import pathlib

import pytest

REPO = pathlib.Path(__file__).resolve().parents[4]
SCRIPT = REPO / "app" / "scripts" / "size_ratchet.py"
BASELINE = REPO / "app" / "scripts" / "size_baseline.json"


@pytest.fixture(scope="module")
def ratchet():
    assert SCRIPT.exists(), f"missing {SCRIPT}"
    spec = importlib.util.spec_from_file_location("size_ratchet", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _tree(tmp_path, big_lines=2100, small_lines=10):
    (tmp_path / "app" / "lib").mkdir(parents=True)
    (tmp_path / "app" / "lib" / "big.py").write_text("".join(f"x{i} = {i}\n" for i in range(big_lines)))
    (tmp_path / "app" / "lib" / "small.js").write_text("".join(f"const a{i} = {i};\n" for i in range(small_lines)))
    (tmp_path / "app" / "lib" / "tests").mkdir()
    (tmp_path / "app" / "lib" / "tests" / "t_test.py").write_text("assert True\n" * 5000)  # tests never count
    return tmp_path


def _files(tmp_path):
    return [str(p.relative_to(tmp_path)) for p in sorted((tmp_path / "app").rglob("*")) if p.is_file()]


def test_one_added_line_to_a_file_over_2000_lines_fails(ratchet, tmp_path):
    root = _tree(tmp_path)
    base = ratchet.measure(root, _files(root))
    assert base["total"] == 2110 and base["files"] == {"app/lib/big.py": 2100}
    with open(root / "app" / "lib" / "big.py", "a") as fh:
        fh.write("x_new = 1\n")
    small = root / "app" / "lib" / "small.js"
    small.write_text("".join(small.read_text().splitlines(keepends=True)[:-1]))  # total stays equal
    violations = ratchet.check(ratchet.measure(root, _files(root)), base)
    assert any("app/lib/big.py" in v for v in violations), violations


def test_one_removed_line_passes(ratchet, tmp_path):
    root = _tree(tmp_path)
    base = ratchet.measure(root, _files(root))
    big = root / "app" / "lib" / "big.py"
    big.write_text("".join(big.read_text().splitlines(keepends=True)[:-1]))
    assert ratchet.check(ratchet.measure(root, _files(root)), base) == []


def test_total_growth_fails_and_a_new_file_over_2000_lines_fails(ratchet, tmp_path):
    root = _tree(tmp_path)
    base = ratchet.measure(root, _files(root))
    (root / "app" / "lib" / "small.js").write_text("const b = 1;\n" * 11)
    assert any("total" in v for v in ratchet.check(ratchet.measure(root, _files(root)), base))
    root2 = _tree(tmp_path / "two")
    base2 = ratchet.measure(root2, _files(root2))
    (root2 / "app" / "lib" / "small.js").write_text("const b = 1;\n" * 2001)
    big = root2 / "app" / "lib" / "big.py"
    big.write_text("".join(big.read_text().splitlines(keepends=True)[:-2000]))  # total goes down
    assert any("small.js" in v for v in ratchet.check(ratchet.measure(root2, _files(root2)), base2))


def test_committed_baseline_names_its_commit_and_the_repo_passes(ratchet):
    base = json.loads(BASELINE.read_text())
    assert len(base["measured_at"]) >= 9 and base["total"] > 0
    assert ratchet.check(ratchet.measure_repo(REPO), base) == []


def test_generated_app_copies_never_count(ratchet):
    # app/scripts/bundle-agent-notebook.mjs copies the agent's inspire_lib.py into app/; only the source counts
    assert not ratchet.is_src("app/inspire_lib.py")
    assert not ratchet.is_src("app/backend/notebook_bundle.js")
    assert ratchet.is_src("app/agent/agent/inspire_lib.py")
