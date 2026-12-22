import ast
import re
from pathlib import Path

LIB = Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py"
NAMES = ("inspire_uc_display_name", "implement_use_case_title", "implement_app_page_id", "implement_distinct_title")
SOURCE = LIB.read_text()


def _functions():
    tree = ast.parse(SOURCE)
    found = {n.name: ast.get_source_segment(SOURCE, n) for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in NAMES}
    assert set(found) == set(NAMES)
    return found


def _namespace(mutate=lambda name, text: text):
    ns = {"re": re}
    for name, text in _functions().items():
        exec(compile(mutate(name, text), name, "exec"), ns)
    return ns


def _titles(ns):
    pages = [{"id": "n06_u01", "use_case_id": "N06-U01", "title": "Churn watch", "subdomain": ""},
             {"id": "n06_u02", "use_case_id": "N06-U02", "title": "Churn watch", "subdomain": ""}]
    case = lambda: {"Name": "Churn watch"}
    return ns["implement_distinct_title"](case(), "N06-U01", pages), ns["implement_distinct_title"](case(), "N06-U02", pages)


def test_req258_must_keep_twin_use_cases_get_a_plain_ordinal_and_never_an_id():
    first, second = _titles(_namespace())
    assert (first, second) == ("Churn watch", "Churn watch (2)")
    assert "N06" not in first + second and "n06" not in (first + second).lower()


def test_req258_must_keep_distinct_subdomains_tell_twins_apart():
    ns = _namespace()
    pages = [{"id": "a", "use_case_id": "A", "title": "Churn watch (Retail)", "subdomain": "Retail"},
             {"id": "b", "use_case_id": "B", "title": "Churn watch (Online)", "subdomain": "Online"}]
    assert ns["implement_distinct_title"]({"Name": "Churn watch", "Subdomain": "Retail"}, "A", pages) == "Churn watch (Retail)"


def test_req258_must_fail_a_copy_that_tells_twins_apart_by_the_use_case_id_is_caught():
    def mutate(name, text):
        return text.replace('f"{name} ({place + 1})"[:80]', 'f"{name} ({uc_id})"[:80]') if name == "implement_distinct_title" else text
    assert mutate("implement_distinct_title", _functions()["implement_distinct_title"]) != _functions()["implement_distinct_title"]
    first, second = _titles(_namespace(mutate))
    assert "N06" in first + second
