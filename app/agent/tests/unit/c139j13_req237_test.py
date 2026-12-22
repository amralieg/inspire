import importlib.util
from pathlib import Path

REAL = Path(__file__).resolve().parents[2] / "agent" / "app_shell" / "server" / "shell_facts.py"
PAGES = [{"id": "n06_u01", "title": "Overview"}, {"id": "n06_u02", "title": "Overview"}, {"id": "n06_u03", "title": "Orders"}, {"id": "n06_u04", "title": ""}]


def _load(tmp_path, mutate=lambda s: s):
    copy = tmp_path / "shell_facts_copy.py"
    copy.write_text(mutate(REAL.read_text()))
    spec = importlib.util.spec_from_file_location("shell_facts_copy", copy)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _leaks_id(module):
    names = module.page_names(PAGES)
    return any("n06" in text for text in names.values()) or "n06" in module.page_label({"id": "n06_u01", "title": ""})


def test_req237_must_keep_person_copy_names_pages_by_title_or_position_never_by_id(tmp_path):
    module = _load(tmp_path)
    assert module.page_names(PAGES) == {"n06_u01": "the first Overview page", "n06_u02": "the second Overview page", "n06_u03": "page Orders", "n06_u04": "the App page"}
    assert module.page_label({"id": "n06_u01"}) == "the App page"
    assert not _leaks_id(module)


def test_req237_must_fail_a_copy_that_falls_back_to_the_internal_id_is_caught(tmp_path):
    from_ = 'return f"page {name}" if name else "the App page"'
    assert from_ in REAL.read_text()
    module = _load(tmp_path, lambda s: s.replace(from_, 'return f"page {name}" if name else "page n06_u01"'))
    assert _leaks_id(module)
